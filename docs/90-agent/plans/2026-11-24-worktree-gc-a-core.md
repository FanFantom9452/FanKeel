---
status: design-intent
---

# worktree gc — A core Implementation Plan

**Goal:** 新增共用的 `removeWorktree`，並把 `residue.js --sweep` 擴充成 gc：多認 `fk/<id8>`、暫存樹、兩種孤兒目錄、以作者＋author date＋subject 判已落地，回報閒置數與待確認的 `claude/*`，CLI 加 `--dry-run`。
**Architecture:** `lib/worktree.js` 只做一件事：先讓 git 移除，git 放手後目錄還在才 `fs.rmSync`，結果以目錄是否還在判定，不看結束碼。`scripts/residue.js` 的 `sweep()` 保留現有兩道門（兩小時安靜、`git cherry`），每一類候選走同一個 `take()`（帶 `force`、只在 `sweepable()` 之後），`dryRun` 時所有寫入都跳過、清單照填。
**Tech Stack:** Node ≥ 22.13（`package.json` `engines`），零依賴，`node:test`；Git 2.56.0.windows.2 實測過 junction 行為。
**Spec:** [2026-11-24-worktree-gc-design.md](2026-11-24-worktree-gc-design.md)
**Planned at:** 4f64050d2

## Global Constraints

- `lib/` 不得 require `scripts/` 或 `hooks/`，只能反向（`CONTRIBUTING.md:20`）。`lib/worktree.js` 只 require `node:*` 與 `./registry.js`。
- `scripts/*.js` 是 `lib/` 之上的薄包裝（`CONTRIBUTING.md:21`）。
- 測試用 `node --test`；每個 export 都要有 importer；新測試檔要先 `git add` 才會被 `tests/source.test.js` 看見（`CONTRIBUTING.md:24`）。
- 不得新增依賴；`package.json` `engines.node` 是 `>=22.13`。
- 檔案開頭 `'use strict';`；`scripts/residue.js` 與 `lib/` 用 4 格縮排；git 一律 `execFileSync`/`spawnSync` 帶 `windowsHide: true`，不經 shell。
- 會建 git repo 的測試名稱結尾加 ` @slow`（`tests/residue-sweep.test.js:33` 的慣例；`npm run test:fast` 用 `--test-skip-pattern=@slow` 跳過）。
- 暫存目錄只從 `tests/tmp.js` 拿（`tmp(prefix)`，exit 時自動刪）。
- `land.js` 印的 `swept 1 spent agent branch(es): worktree-agent-spent` 被 `tests/land.test.js:129`、`tests/land-branch.test.js:156` 逐字比對，agent 那一行的字樣不得改。
- Invariant 1：sweep 只讀別的 session 的 registry entry，從不寫（spec §2）。
- 版本號只由 `scripts/version.js` 動（`CONTRIBUTING.md:29`），本組不動。

## Risks

- Windows 上 `git worktree remove --force` 對含 junction 的目錄**結束碼 0、登記解除、目錄還在**（2026-11-24：31 次全成功，6 個留殼）— Task 1 — `removed`／`left` 一律在 git 回來之後用 `fs.existsSync(dir)` 判定，結束碼只用來決定要不要查登記；`refused` 只在結束碼非 0 **且** 仍登記時給。查登記本身失敗（`git worktree list` 回非 0）也當 refused，因為證明不了 git 已放手，不碰目錄。
- 測試在 Windows 上用 `cmd /c mklink /J` 建 junction；Git for Windows 可能把 junction 當 symlink，`.gitignore` 的 `node_modules/`（帶斜線只配目錄）會配不到而變 untracked，使 sweepable 判髒 — Task 1、Task 2 — fixture 的 `.gitignore` 一律寫 `node_modules`（不帶斜線）。
- `sweep()` 掃 `os.tmpdir()`；`tests/land*.test.js` 以真實 `now` 呼叫 sweep，會掃到本機真的 `%TEMP%` — Task 2 — 沒登記的暫存目錄只在「它或下一層的 `.git` 檔指進本 repo 的 git common dir」時才刪（比 spec §2 窄，理由寫在 notes 檔），未滿 24 小時的不出聲也不進 `kept`；本組新測試的每次 sweep 都把 `TEMP`/`TMP`/`TMPDIR` 指向 scratch。
- macOS 的 `/var/folders` 在 git 眼中是 `/private/var/folders` — Task 2 — 登記路徑與目錄比對一律過 `realpathSync.native`（`real()`），暫存根同時用 `os.tmpdir()` 與它的 realpath（同 `lib/stall.js:314` 的做法）。
- `worktreeLine` 的「清單皆空」可讀成四個清單或兩個 — Task 3 — 取 `removed` 與 `orphans`（就是可清數的兩個），`kept` 不算：否則任何有 live session worktree 的 repo、甚至非 repo 目錄都會印一行。
- 閒置數對每個候選跑 `touchedSince`，orient 在大 repo 會慢 — Task 3 — 先比目錄 mtime，未過兩小時就不走樹；C 組量 orient 耗時時以此為準。

## Task 1: `removeWorktree` 共用移除

**Files:**
- Modify: `lib/worktree.js` — 新檔；`removeWorktree(root, dir, { force })`
- Read: `lib/registry.js` — `sleepMs`（`module.exports` 第 1527 行附近）
- Read: `scripts/commit.js` — `:224-239` 現行的 remove＋重試＋補刪，本 helper 取代的形狀
- Test: `tests/worktree-remove.test.js`

**Interfaces:**
- Consumes: none
- Produces: `removeWorktree(root: string, dir: string, { force = false } = {}) → { removed: boolean, left: boolean, refused: string | null }`（`lib/worktree.js`；與 index `## 共用介面` 第一列逐字相同）

**Dispatch:** implementer, opus, high — architectural 類任務的 floor；git 放手與否的判定（結束碼、登記、目錄三者）要推理，不是抄寫。

1. 寫失敗測試。在 `tests/worktree-remove.test.js` 寫：

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { removeWorktree } = require('../lib/worktree.js');
const tmp = require('./tmp.js');

function repo() {
    const root = tmp('fankeel-wtrm-');
    const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
    git('init', '-q');
    git('config', 'user.email', 't@example.com');
    git('config', 'user.name', 'T');
    // No trailing slash: Git for Windows may see a junction as a symlink, which a
    // directory-only pattern does not match.
    fs.writeFileSync(path.join(root, '.gitignore'), 'node_modules\n.fankeel\n');
    fs.writeFileSync(path.join(root, 'a.txt'), 'a\n');
    git('add', '-A');
    git('commit', '-qm', 'first');
    return { root, git };
}

function tree(r, name) {
    const where = path.join(r.root, '.fankeel', 'worktrees', name);
    r.git('worktree', 'add', '-q', '-b', 'fk/' + name, where);
    return where;
}

function junction(target, link) {
    if (process.platform === 'win32') execFileSync('cmd', ['/c', 'mklink', '/J', link, target], { stdio: 'ignore' });
    else fs.symlinkSync(target, link, 'dir');
}

const registered = (r, name) => r.git('worktree', 'list', '--porcelain').includes('/' + name);

test('a clean worktree is unregistered and its directory gone @slow', () => {
    const r = repo();
    const where = tree(r, 'aaaaaaaa');
    assert.deepEqual(removeWorktree(r.root, where), { removed: true, left: false, refused: null });
    assert.equal(fs.existsSync(where), false);
    assert.equal(registered(r, 'aaaaaaaa'), false);
});

test('without force an edited tracked file is refused and the tree left whole @slow', () => {
    const r = repo();
    const where = tree(r, 'bbbbbbbb');
    fs.writeFileSync(path.join(where, 'a.txt'), 'edited\n');
    const res = removeWorktree(r.root, where);
    assert.equal(res.removed, false);
    assert.equal(res.left, false);
    assert.equal(typeof res.refused, 'string');
    assert.ok(res.refused.length > 0);
    assert.equal(fs.readFileSync(path.join(where, 'a.txt'), 'utf8'), 'edited\n');
    assert.equal(registered(r, 'bbbbbbbb'), true);
    assert.equal(removeWorktree(r.root, where, { force: true }).removed, true, 'force takes it');
});

test('a junction inside goes with the tree and its target survives @slow', () => {
    const r = repo();
    const where = tree(r, 'cccccccc');
    const outside = tmp('fankeel-wtrm-outside-');
    fs.writeFileSync(path.join(outside, 'keep.txt'), 'keep');
    junction(outside, path.join(where, 'node_modules'));
    const res = removeWorktree(r.root, where);
    assert.deepEqual(res, { removed: true, left: false, refused: null });
    assert.equal(fs.existsSync(where), false);
    assert.equal(fs.readFileSync(path.join(outside, 'keep.txt'), 'utf8'), 'keep');
});
```

2. 跑它，看它失敗（`Cannot find module '../lib/worktree.js'`）：

```
node --test tests/worktree-remove.test.js
```

3. 寫實作。在 `lib/worktree.js` 寫：

```js
'use strict';

// One way to take a worktree away, shared by scripts/commit.js, scripts/land.js
// and residue.js --sweep (docs/90-agent/plans/2026-11-24-worktree-gc-design.md §1).
//
// git goes first and without --force unless asked: git refusing a tree whose
// tracked files are edited is the protection commit.js relies on. What is
// decided after git returns is read off the disk, never off the exit code: on
// Windows `git worktree remove --force` exits 0 and unregisters a tree whose
// directory a junction keeps (2026-11-24: 31 removals succeeded, 6 left a shell).
// fs.rmSync does not follow a junction, so what it points at survives.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { sleepMs } = require('./registry.js');

// scripts/commit.js REMOVE_RETRY_MS: a Windows file handle let go a moment later.
const RETRY_MS = 1000;

const norm = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));

function run(root, args) {
    return spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
}

// true, false, or null when the listing itself failed.
function registered(root, dir) {
    const r = run(root, ['worktree', 'list', '--porcelain']);
    if (r.status !== 0) return null;
    const want = norm(dir);
    return r.stdout.split(/\r?\n/).some((l) => l.startsWith('worktree ') && norm(l.slice('worktree '.length)) === want);
}

function firstLine(r) {
    const text = String(r.stderr || '') + '\n' + (r.error ? r.error.message : '');
    return text.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || 'git worktree remove failed';
}

function removeWorktree(root, dir, { force = false } = {}) {
    const args = ['worktree', 'remove'].concat(force ? ['--force'] : [], [dir]);
    let r = run(root, args);
    if (r.status !== 0 && process.platform === 'win32' && registered(root, dir) === true) {
        sleepMs(RETRY_MS);
        r = run(root, args);
    }
    // Refused only while git still holds the registration; a listing that failed
    // cannot show git let go, so the directory is not touched either.
    if (r.status !== 0 && registered(root, dir) !== false) return { removed: false, left: false, refused: firstLine(r) };
    if (fs.existsSync(dir)) {
        try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* read below */ }
    }
    const left = fs.existsSync(dir);
    return { removed: !left, left, refused: null };
}

module.exports = { removeWorktree };
```

4. 跑它，看它通過：

```
node --test tests/worktree-remove.test.js
```

5. Commit：

```
git add lib/worktree.js tests/worktree-remove.test.js
git commit -m "feat: lib/worktree.js removeWorktree — git first, then the shell a junction leaves"
```

## Task 2: sweep 認得 fk、暫存樹、孤兒目錄，並以作者身分判已落地

**Files:**
- Modify: `scripts/residue.js` — 頂部 require；新增 `holdsWork`、`tempBases`、`tempRoot`、`headAge`、`quietFor`、`oursTemp`、模組層 `norm`／`real`；`sweep()`（現 `:467-521`）整段換掉；`function sweep` 上方的註解（現 `:413-420`，「agent-* … never forced」）改寫
- Read: `lib/registry.js` — `readActive`、`findStateRoot`（residue.js 已 require）
- Read: `tests/residue-sweep.test.js` — fixture 寫法；它要繼續綠
- Read: `tests/tmp.js` — `tmp(prefix)`
- Read: `tests/residue-nested.test.js` — 步驟 7 跑它；它要繼續綠
- Read: `tests/residue-inuse.test.js` — 步驟 7 跑它；它要繼續綠
- Test: `tests/residue-sweep-gc.test.js`

**Interfaces:**
- Consumes: `removeWorktree(root, dir, { force = false } = {}) → { removed, left, refused }`（Task 1）
- Produces: `sweep(root, { now = Date.now(), dryRun = false } = {}) → { removed: string[], kept: { name: string, why: string }[], orphans: string[] }`（Task 3 補上 `confirm`、`idle`）；sweep 內的 `ids`、`take`、`gone`、`trees`、`withTree`、`live`、`branches`、`listed` 等區域名稱，Task 3 直接沿用

**Dispatch:** implementer, opus, high — architectural 類任務的 floor；四類候選共用兩道門、dryRun 不得漏掉任何一個寫入點，要推理。

1. 寫失敗測試。在 `tests/residue-sweep-gc.test.js` 寫：

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { sweep } = require('../scripts/residue.js');
const tmp = require('./tmp.js');

const HOUR = 3600000;
const later = () => Date.now() + 25 * HOUR;
const key = (p) => {
    let r = path.resolve(p);
    try { r = fs.realpathSync.native(r); } catch (e) { /* gone */ }
    return process.platform === 'win32' ? r.toLowerCase() : r;
};

// Every sweep here runs with the temp directory pointed at a scratch one: sweep
// deletes old fankeel-* temp directories, and the machine's own are not ours.
function inTemp(dir, fn) {
    const names = ['TEMP', 'TMP', 'TMPDIR'];
    const saved = names.map((k) => process.env[k]);
    for (const k of names) process.env[k] = dir;
    try { return fn(); } finally {
        names.forEach((k, i) => { if (saved[i] === undefined) delete process.env[k]; else process.env[k] = saved[i]; });
    }
}

function repo() {
    const root = tmp('fankeel-gc-');
    const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
    git('init', '-q');
    git('config', 'user.email', 't@example.com');
    git('config', 'user.name', 'T');
    fs.writeFileSync(path.join(root, '.gitignore'), '.claude/worktrees/\n.fankeel/\nnode_modules\n');
    fs.writeFileSync(path.join(root, 'base.txt'), 'base\n');
    git('add', '-A');
    git('commit', '-qm', 'first');
    return { root, git };
}

function agent(r, name, file) {
    const where = path.join(r.root, '.claude', 'worktrees', name);
    r.git('worktree', 'add', '-q', '-b', 'worktree-' + name, where);
    fs.writeFileSync(path.join(where, file), name);
    execFileSync('git', ['add', '-A'], { cwd: where });
    execFileSync('git', ['commit', '-qm', name], { cwd: where });
    return { where, sha: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: where, encoding: 'utf8' }).trim() };
}

function fk(r, id, active) {
    const where = path.join(r.root, '.fankeel', 'worktrees', id);
    r.git('worktree', 'add', '-q', '-b', 'fk/' + id, where);
    const sessions = path.join(r.root, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    fs.writeFileSync(path.join(sessions, id + '-0000-4000-8000-000000000001.json'), JSON.stringify({
        task: 't', stage: 'build', active, worktree: { path: '.fankeel/worktrees/' + id, branch: 'fk/' + id },
    }) + '\n');
    return where;
}

function junction(target, link) {
    if (process.platform === 'win32') execFileSync('cmd', ['/c', 'mklink', '/J', link, target], { stdio: 'ignore' });
    else fs.symlinkSync(target, link, 'dir');
}

// The design's verification list (a)-(f), in one repository.
function world() {
    const r = repo();
    const a = fk(r, 'aaaaaaaa', false);
    const b = fk(r, 'bbbbbbbb', true);
    const tmpBase = tmp('fankeel-gc-tmp-');
    const c = path.join(tmpBase, 'fankeel-ab-pin-x', 'wt');
    fs.mkdirSync(path.dirname(c), { recursive: true });
    r.git('worktree', 'add', '-q', '--detach', c);
    r.git('worktree', 'lock', '--reason', 'initializing', c);
    const stray = path.join(tmpBase, 'fankeel-base-y');
    fs.mkdirSync(path.join(stray, 'tree'), { recursive: true });
    fs.writeFileSync(path.join(stray, 'tree', '.git'), 'gitdir: ' + path.join(r.root, '.git', 'worktrees', 'tree') + '\n');
    const foreign = path.join(tmpBase, 'fankeel-base-z');
    fs.mkdirSync(foreign);
    fs.writeFileSync(path.join(foreign, 'x.txt'), 'another checkout');
    const d = agent(r, 'agent-d', 'd.txt');
    r.git('cherry-pick', '--no-commit', d.sha);
    fs.appendFileSync(path.join(r.root, 'd.txt'), ' changed on the way in\n');
    r.git('add', '-A');
    r.git('commit', '-q', '-C', d.sha);
    const e = agent(r, 'agent-e', 'e.txt');
    r.git('cherry-pick', e.sha);
    const outside = tmp('fankeel-gc-outside-');
    fs.writeFileSync(path.join(outside, 'keep.txt'), 'keep');
    junction(outside, path.join(e.where, 'node_modules'));
    const f = path.join(r.root, '.fankeel', 'worktrees', 'ffffffff');
    fs.mkdirSync(f, { recursive: true });
    fs.writeFileSync(path.join(f, 'left.txt'), 'x');
    return { r, a, b, c, stray, foreign, d: d.where, e: e.where, f, outside, tmpBase };
}

const branchesOf = (list) => list.filter((n) => !path.isAbsolute(n)).sort();
const pathsOf = (list) => list.filter((n) => path.isAbsolute(n)).map(key).sort();

test('dryRun names what sweep would take and takes nothing @slow', () => {
    const w = world();
    const result = inTemp(w.tmpBase, () => sweep(w.r.root, { now: later(), dryRun: true }));
    assert.deepEqual(branchesOf(result.removed), ['fk/aaaaaaaa', 'worktree-agent-d', 'worktree-agent-e']);
    assert.deepEqual(pathsOf(result.removed), [key(w.c)]);
    assert.deepEqual(pathsOf(result.orphans), [key(w.f), key(w.stray)].sort());
    for (const p of [w.a, w.b, w.c, w.d, w.e, w.f, w.stray, w.foreign]) assert.equal(fs.existsSync(p), true, p + ' survives a dry run');
    assert.match(w.r.git('branch', '--list', 'fk/aaaaaaaa'), /fk\/aaaaaaaa/);
    assert.match(w.r.git('worktree', 'list', '--porcelain'), /locked/);
});

test('sweep takes the stood-down fk tree, the old temp tree, the re-hashed and junctioned agent trees and the orphans @slow', () => {
    const w = world();
    const result = inTemp(w.tmpBase, () => sweep(w.r.root, { now: later() }));
    for (const p of [w.a, w.c, path.dirname(w.c), w.d, w.e, w.f, w.stray]) assert.equal(fs.existsSync(p), false, p + ' is gone');
    assert.equal(fs.existsSync(w.b), true, 'a live session keeps its tree');
    assert.equal(fs.existsSync(w.foreign), true, 'a temp directory no .git ties to this repo is not ours');
    assert.equal(fs.readFileSync(path.join(w.outside, 'keep.txt'), 'utf8'), 'keep', 'the junction target survives');
    assert.equal(w.r.git('branch', '--list', 'fk/aaaaaaaa'), '');
    assert.match(w.r.git('branch', '--list', 'fk/bbbbbbbb'), /fk\/bbbbbbbb/);
    const why = Object.fromEntries(result.kept.map((k) => [k.name, k.why]));
    assert.equal(why['fk/bbbbbbbb'], 'session bbbbbbbb 還在');
    const entry = JSON.parse(fs.readFileSync(path.join(w.r.root, '.fankeel', 'sessions', 'aaaaaaaa-0000-4000-8000-000000000001.json'), 'utf8'));
    assert.equal(entry.worktree.path, '.fankeel/worktrees/aaaaaaaa', 'sweep never writes another session\'s entry');
});

test('a temp tree under a day old is kept @slow', () => {
    const w = world();
    const result = inTemp(w.tmpBase, () => sweep(w.r.root, { now: Date.now() + 3 * HOUR }));
    assert.equal(fs.existsSync(w.c), true);
    assert.ok(result.kept.some((k) => key(k.name) === key(w.c) && /24 hours/.test(k.why)));
});

test('a commit landed under a new author date is still work HEAD lacks @slow', () => {
    const r = repo();
    const a = agent(r, 'agent-redo', 'r.txt');
    fs.writeFileSync(path.join(r.root, 'r.txt'), 'redone\n');
    r.git('add', '-A');
    execFileSync('git', ['commit', '-qm', 'agent-redo'], { cwd: r.root, env: { ...process.env, GIT_AUTHOR_DATE: '2001-01-01T00:00:00Z' } });
    const result = inTemp(tmp('fankeel-gc-tmp-'), () => sweep(r.root, { now: later() }));
    assert.equal(fs.existsSync(a.where), true);
    assert.match(Object.fromEntries(result.kept.map((k) => [k.name, k.why]))['worktree-agent-redo'], /commits HEAD lacks/);
});
```

2. 跑它，看它失敗（fk 與暫存樹不在 `removed`、目錄都還在）：

```
node --test tests/residue-sweep-gc.test.js
```

3. 寫實作。在 `scripts/residue.js` 的 require 區，`const path = require('node:path');` 之後加 `os`，`rootCounts` 那行之後加 `removeWorktree`：

```js
const os = require('node:os');
const { removeWorktree } = require('../lib/worktree.js');
```

4. 在 `scripts/residue.js`，`function sweepable(w, now) {...}` 結束之後、`function sweep` 之前，加入：

```js
// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §2-§3.
const DAY_MS = 24 * 3600000;
const TEMP_TREE = /^fankeel-(ab-pin|base|drive-plugin)-/;
const IDENTITY = '%an <%ae>%x1f%at%x1f%s';

const norm = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
// macOS's /var/folders is /private/var/folders to git.
const real = (p) => { try { return norm(fs.realpathSync.native(p)); } catch (e) { return norm(p); } };

// True when `ref` may hold work HEAD lacks. A `+` from `git cherry` still counts
// as landed when HEAD's history has a commit with the same author, author date
// and subject: cherry-pick and rebase keep the author date, so a new hash still
// matches (§3). A re-dispatched implementer writes a new date and stays `+`.
function holdsWork(root, ref, ids) {
    const cherry = git(root, ['cherry', 'HEAD', ref]);
    if (cherry === null) return true;
    for (const line of cherry) {
        if (!line.startsWith('+')) continue;
        const id = git(root, ['log', '-1', '--format=' + IDENTITY, line.slice(2).trim()]);
        if (!id || !ids().has(id[0])) return true;
    }
    return false;
}

// lib/stall.js:314: the temp directory as named and as resolved.
function tempBases() {
    const t = os.tmpdir();
    let resolved = t;
    try { resolved = fs.realpathSync.native(t); } catch (e) { /* keep the name */ }
    return [...new Set([t, resolved])];
}

// The directory right under the temp directory that names a temp tree — the
// tree itself (drive.js) or its parent (ab-pin/wt, base/tree) — or null.
function tempRoot(p, bases) {
    const raw = path.resolve(p);
    const at = norm(raw);
    for (const b of bases) {
        const nb = norm(b);
        if (!at.startsWith(nb + path.sep)) continue;
        const top = at.slice(nb.length + 1).split(path.sep)[0];
        if (TEMP_TREE.test(top)) return raw.slice(0, nb.length + 1 + top.length);
    }
    return null;
}

// Milliseconds since HEAD's commit; the directory's mtime when there is no HEAD
// (a `git worktree add` killed halfway); null when neither can be read.
function headAge(dir, now) {
    const t = git(dir, ['log', '-1', '--format=%ct', 'HEAD']);
    if (t && t[0]) return now - Number(t[0]) * 1000;
    try { return now - fs.statSync(dir).mtimeMs; } catch (e) { return null; }
}

function quietFor(dir, now, ms) {
    try {
        if (now - fs.statSync(dir).mtimeMs < ms) return false;
    } catch (e) { return false; }
    return touchedSince(dir, now - ms) === null;
}

// An unregistered temp directory is this repository's only when a `.git` file in
// it, or one level down, points into this repository's git directory: another
// checkout's suite makes the same names under the same %TEMP%.
function oursTemp(dir, commons) {
    const probe = [dir];
    try {
        for (const d of fs.readdirSync(dir, { withFileTypes: true })) if (d.isDirectory()) probe.push(path.join(dir, d.name));
    } catch (e) { return false; }
    return probe.some((p) => {
        let m;
        try { m = /^gitdir:\s*(.+)$/m.exec(fs.readFileSync(path.join(p, '.git'), 'utf8')); } catch (e) { return false; }
        if (!m) return false;
        const target = path.resolve(p, m[1].trim());
        return [norm(target), real(target)].some((t) => commons.some((c) => t.startsWith(c + path.sep)));
    });
}
```

5. 在 `scripts/residue.js`，把整個 `function sweep(root, { now = Date.now() } = {}) {...}`（現 `:467-521`，到 `return { removed, kept, orphans };` 與其後的 `}`）換成：

```js
function sweep(root, { now = Date.now(), dryRun = false } = {}) {
    const removed = [];
    const kept = [];
    const gone = new Set();
    let seen = null;
    const ids = () => seen || (seen = new Set(git(root, ['log', '--format=' + IDENTITY, 'HEAD']) || []));
    // Only past sweepable() or the temp tree's day: --force is what takes the
    // ignored node_modules and the junction, and lib/worktree.js deletes the shell.
    const take = (w) => {
        if (dryRun) return null;
        const r = removeWorktree(root, w.path, { force: true });
        if (r.refused) return 'git worktree remove refused: ' + r.refused;
        if (r.left) return 'unregistered, but its directory is still on disk';
        gone.add(norm(w.path));
        return null;
    };
    const listed = worktreesOf(root);
    const trees = new Map(listed.filter((w) => w.branch).map((w) => [w.branch, w]));
    const withTree = checkedOut(root);
    // Invariant 1: another session's entry is read here, never written.
    const live = readActive(findStateRoot(root) || root).map((e) => e.sessionId.toLowerCase());
    const branches = (pattern) => git(root, ['branch', '--list', pattern, '--format=%(refname:short)']);
    const agents = branches('worktree-agent-*');
    if (agents === null) kept.push({ name: root, why: 'git branch --list failed' });
    const fks = (branches('fk/*') || []).map((s) => s.trim()).filter((s) => /^fk\/[0-9a-f]{8}$/i.test(s));
    for (const name of (agents || []).map((s) => s.trim()).filter(Boolean).concat(fks)) {
        const id8 = name.startsWith('fk/') ? name.slice(3).toLowerCase() : null;
        if (id8 && live.some((id) => id.startsWith(id8))) { kept.push({ name, why: 'session ' + id8 + ' 還在' }); continue; }
        const w = trees.get(name);
        if (id8 && !w && withTree.has(name)) { kept.push({ name, why: 'checked out in the main or the current worktree' }); continue; }
        if (holdsWork(root, name, ids)) { kept.push({ name, why: 'holds commits HEAD lacks' }); continue; }
        if (w) {
            const why = sweepable(w, now) || take(w);
            if (why) { kept.push({ name, why }); continue; }
        }
        if (!dryRun && git(root, ['branch', '-D', name]) === null) { kept.push({ name, why: 'git branch -D failed' }); continue; }
        removed.push(name);
    }
    for (const w of listed.filter((t) => !t.branch && path.basename(t.path).startsWith('agent-'))) {
        const name = path.normalize(w.path);
        const head = git(w.path, ['rev-parse', 'HEAD']);
        if (!head || !head[0] || holdsWork(root, head[0], ids)) { kept.push({ name, why: 'holds commits HEAD lacks' }); continue; }
        const why = sweepable(w, now) || take(w);
        if (why) { kept.push({ name, why }); continue; }
        removed.push(name);
    }
    // Temp trees are thrown away by design, so no git cherry. A lock — the
    // `initializing` a killed `git worktree add` leaves — would make --force refuse.
    const bases = tempBases();
    for (const w of listed) {
        const top = tempRoot(w.path, bases);
        if (!top) continue;
        const name = path.normalize(w.path);
        const age = headAge(w.path, now);
        if (age === null) { kept.push({ name, why: 'temp worktree cannot be dated' }); continue; }
        if (age < DAY_MS) { kept.push({ name, why: 'temp worktree HEAD is under 24 hours old' }); continue; }
        if (!dryRun) git(root, ['worktree', 'unlock', w.path]);
        const why = take(w);
        if (why) { kept.push({ name, why }); continue; }
        if (!dryRun && norm(top) !== norm(w.path)) {
            try { fs.rmSync(top, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* the next sweep's orphan pass */ }
        }
        removed.push(name);
    }
    // Directories no `git worktree list` entry points at: Windows unregistered one
    // and a locked file kept it (TODO worktree remove 失敗堆積), or a run was killed.
    // Unfiltered: `listed` drops the main and the current worktree, and is empty
    // when the call fails, which would make every registered directory an orphan.
    const orphans = [];
    const raw = git(root, ['worktree', 'list', '--porcelain']);
    const registered = (raw || []).filter((l) => l.startsWith('worktree ')).map((l) => real(l.slice('worktree '.length)));
    const inUse = worktreesInUse(root).map(real);
    const common = (git(root, ['rev-parse', '--path-format=absolute', '--git-common-dir']) || [])[0];
    const commons = common ? [...new Set([norm(common), real(common)])] : [];
    if (raw === null) kept.push({ name: root, why: 'git worktree list failed' });
    const spots = raw === null ? [] : [
        // A desktop session's worktree is .claude/worktrees/<name>: only agent-* here.
        { dir: path.join(root, '.claude', 'worktrees'), match: (n) => n.startsWith('agent-'), quiet: SWEEP_QUIET_MS, what: 'orphaned agent directory', loud: true },
        { dir: path.join(root, '.fankeel', 'worktrees'), match: () => true, quiet: SWEEP_QUIET_MS, what: 'orphaned fankeel worktree directory', loud: true },
        ...bases.map((dir) => ({ dir, match: (n) => TEMP_TREE.test(n), quiet: DAY_MS, what: 'orphaned temp directory', loud: false, own: true })),
    ];
    const done = new Set();
    for (const spot of spots) {
        let entries = [];
        try { entries = fs.readdirSync(spot.dir, { withFileTypes: true }); } catch (e) { /* nothing there */ }
        for (const d of entries) {
            if (!d.isDirectory() || !spot.match(d.name)) continue;
            const where = path.normalize(path.join(spot.dir, d.name));
            const at = real(where);
            if (done.has(at)) continue;
            done.add(at);
            if (registered.some((r) => r === at || r.startsWith(at + path.sep))) continue;
            if (spot.own && !oursTemp(where, commons)) continue;
            if (inUse.includes(at)) { kept.push({ name: where, why: 'in use by a live session' }); continue; }
            if (!quietFor(where, now, spot.quiet)) {
                if (spot.loud) kept.push({ name: where, why: spot.what + ' modified in the last two hours' });
                continue;
            }
            if (!dryRun) {
                try { fs.rmSync(where, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* checked below */ }
                if (fs.existsSync(where)) { kept.push({ name: where, why: spot.what + ' could not be deleted' }); continue; }
            }
            orphans.push(where);
        }
    }
    return { removed, kept, orphans };
}
```

6. 在 `scripts/residue.js`，把 `function sweep` 上方的註解（現 `:413-420`，`// Every worktree-agent-* branch …` 到 `… two hours, may be an agent still running and is kept.`）換成：

```js
// Every spent worktree is removed: an agent-* or fk/* branch whose commits
// HEAD already has (same patch, or same author, date and subject), a temp
// tree of this repo older than the quiet window, and an orphan directory
// under .claude/worktrees/ or .fankeel/worktrees/ that no worktree entry
// names. A tree that passed sweepable() is removed with force through
// removeWorktree, so a junction or a locked file does not keep it
// registered; one whose directory stays on disk is said as left. Anything
// holding uncommitted files or a commit HEAD lacks is kept and said
// (TODO agent 分支與 worktree 殘留). A worktree in use by a live session, or
// whose directory or any file under it, outside .git and node_modules, was
// modified within the last two hours, may be an agent still running and is
// kept.
```

7. 跑新測試與既有 sweep 測試，看它們通過：

```
node --test tests/residue-sweep-gc.test.js tests/residue-sweep.test.js tests/residue-nested.test.js tests/residue-inuse.test.js
```

8. Commit：

```
git add scripts/residue.js tests/residue-sweep-gc.test.js
git commit -m "feat: residue sweep takes spent fk trees, old temp trees and orphan dirs; same author+date+subject counts as landed"
```

## Task 3: 閒置數、待確認的 `claude/*`、`worktreeLine` 與 `--dry-run`

**Files:**
- Modify: `scripts/residue.js` — `sweep()` 的 `return` 前加 `confirm`、`idle`；`sweepLines` 多 `{ dryRun }`；新增 `worktreeLine`；`parseArgs` 與 CLI 加 `--dry-run`；`module.exports` 加 `worktreeLine`
- Read: `tests/land-branch.test.js` — `:156` 同一行的逐字比對
- Read: `tests/land.test.js` — `:129` 逐字比對的 `swept 1 spent agent branch(es): …`，必須照舊
- Read: `scripts/land.js:422` — 單參數呼叫 `sweepLines(sweep(...))`，它印出的行跟著變
- Test: `tests/residue-sweep-gc.test.js`

**Interfaces:**
- Consumes: Task 2 的 `sweep()` 與其區域名稱 `ids`、`gone`、`trees`、`withTree`、`live`、`branches`、`listed`；`holdsWork(root, ref, ids)`、`quietFor(dir, now, ms)`、`norm(p)`、`DAY_MS`（Task 2 的模組層）
- Produces: `sweep(root, { now = Date.now(), dryRun = false } = {}) → { removed: string[], kept: { name: string, why: string }[], orphans: string[], confirm: { branch: string, worktree: string | null }[], idle: number }`；`worktreeLine(result, limit) → string | null`；`sweepLines(result, { dryRun = false } = {}) → string[]`；CLI `residue.js --dry-run`（結束碼 0）— 皆與 index `## 共用介面` 相同

**Dispatch:** implementer, opus, high — architectural 類任務的 floor；閒置的定義與 land 報告、orient 的數字要對得上，`sweepLines` 改動不得動到兩個 land 測試逐字比對的那一行。

1. 寫失敗測試。在 `tests/residue-sweep-gc.test.js`，把頂部兩行 require 換成：

```js
const { execFileSync, spawnSync } = require('node:child_process');
const { sweep, sweepLines, worktreeLine } = require('../scripts/residue.js');
```

2. 在 `tests/residue-sweep-gc.test.js` 檔尾加：

```js
function claudeBranch(r, name) {
    r.git('checkout', '-q', '-b', name);
    fs.writeFileSync(path.join(r.root, 'g.txt'), 'g\n');
    r.git('add', '-A');
    r.git('commit', '-qm', name);
    const sha = r.git('rev-parse', 'HEAD');
    r.git('checkout', '-q', '-');
    r.git('cherry-pick', sha);
}

test('a landed claude/* branch quiet a day is listed to confirm and never deleted @slow', () => {
    const w = world();
    claudeBranch(w.r, 'claude/x');
    const fresh = inTemp(w.tmpBase, () => sweep(w.r.root, { dryRun: true }));
    assert.deepEqual(fresh.confirm, [], 'a branch touched within a day is not asked about');
    const dry = inTemp(w.tmpBase, () => sweep(w.r.root, { now: later(), dryRun: true }));
    assert.deepEqual(dry.confirm, [{ branch: 'claude/x', worktree: null }]);
    const lines = sweepLines(dry, { dryRun: true });
    assert.ok(lines.some((l) => l.startsWith('would sweep ')), lines.join('\n'));
    assert.ok(lines.some((l) => l.startsWith('would delete 2 orphaned directory(ies): ')), lines.join('\n'));
    assert.ok(lines.includes('confirm claude/x - — 已落地、24 小時沒動，land 時問'), lines.join('\n'));
    const result = inTemp(w.tmpBase, () => sweep(w.r.root, { now: later() }));
    assert.deepEqual(result.confirm, [{ branch: 'claude/x', worktree: null }]);
    assert.match(w.r.git('branch', '--list', 'claude/x'), /claude\/x/, 'sweep never deletes claude/*');
});

test('idle counts registered trees no live entry points at, quiet two hours @slow', () => {
    const w = world();
    assert.equal(inTemp(w.tmpBase, () => sweep(w.r.root, { dryRun: true })).idle, 0, 'everything was just touched');
    assert.equal(inTemp(w.tmpBase, () => sweep(w.r.root, { now: later(), dryRun: true })).idle, 4, 'a, c, d, e — b is live');
    assert.equal(inTemp(w.tmpBase, () => sweep(w.r.root, { now: later() })).idle, 0, 'what was idle was taken');
});

test('worktreeLine prints idle and clearable, and the limit only past it', () => {
    const r = (idle, removed, orphans) => ({ removed, kept: [{ name: 'fk/bbbbbbbb', why: 'session bbbbbbbb 還在' }], orphans, confirm: [], idle });
    assert.equal(worktreeLine(r(0, [], []), 10), null);
    assert.equal(worktreeLine(r(3, ['fk/aaaaaaaa'], ['x']), 10), 'worktrees: 3 閒置 (2 可清 — residue.js --sweep)');
    assert.equal(worktreeLine(r(10, [], []), 10), 'worktrees: 10 閒置 (0 可清 — residue.js --sweep)');
    assert.equal(worktreeLine(r(11, [], []), 10), 'worktrees: 11 閒置 (0 可清 — residue.js --sweep) — 超過 worktree.limit 10');
});

test('residue.js --dry-run says what it keeps, deletes nothing and exits 0 @slow', () => {
    const w = world();
    const env = { ...process.env, TEMP: w.tmpBase, TMP: w.tmpBase, TMPDIR: w.tmpBase };
    const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'residue.js'), '--dry-run', '--root', w.r.root], { encoding: 'utf8', env });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /kept fk\/bbbbbbbb — session bbbbbbbb 還在/);
    for (const p of [w.a, w.b, w.c, w.d, w.e, w.f]) assert.equal(fs.existsSync(p), true, p);
});
```

3. 跑它，看它失敗（`worktreeLine is not a function`、`confirm` 為 undefined）：

```
node --test tests/residue-sweep-gc.test.js
```

4. 寫實作。在 `scripts/residue.js` 的 `sweep()` 內，把最後一行 `return { removed, kept, orphans };` 換成：

```js
    // §6: claude/* is never deleted here — nothing in the repository says whether
    // that desktop session is still open. Landed, clean and a day quiet is put to
    // the user once, at land.
    const confirm = [];
    for (const name of (branches('claude/*') || []).map((s) => s.trim()).filter(Boolean)) {
        const w = trees.get(name);
        if (!w && withTree.has(name)) continue;
        if (holdsWork(root, name, ids)) continue;
        const tip = git(root, ['log', '-1', '--format=%ct', name]);
        if (!tip || !tip[0] || now - Number(tip[0]) * 1000 < DAY_MS) continue;
        if (w) {
            if (w.inUse || !quietFor(w.path, now, DAY_MS)) continue;
            const status = git(w.path, ['status', '--porcelain']);
            if (status === null || status.length) continue;
        }
        confirm.push({ branch: name, worktree: w ? path.normalize(w.path) : null });
    }
    // §4: build runs dispatch.inflight implementer trees at once, so the limit is
    // compared with the trees no live entry points at, quiet the same two hours
    // sweepable() asks — not with the registered total. A tree whose directory
    // is gone is idle: nobody can be working in it.
    const liveFk = (b) => Boolean(b) && /^fk\//.test(b) && live.some((id) => id.startsWith(b.slice(3).toLowerCase()));
    const idle = listed.filter((w) => !gone.has(norm(w.path)) && !w.inUse && !liveFk(w.branch)
        && (!fs.existsSync(w.path) || quietFor(w.path, now, SWEEP_QUIET_MS))).length;
    return { removed, kept, orphans, confirm, idle };
```

5. 在 `scripts/residue.js`，把整個 `function sweepLines(result) {...}`（現 `:523-529`）換成下面兩個函式。agent 那一行字樣不變（`tests/land.test.js:129`、`tests/land-branch.test.js:156` 逐字比對）：

```js
const AGENT_SWEPT = /^worktree-agent-|[\\/]agent-[^\\/]+$/;

function sweepLines(result, { dryRun = false } = {}) {
    const lines = [];
    const verb = dryRun ? 'would sweep ' : 'swept ';
    const agent = result.removed.filter((n) => AGENT_SWEPT.test(n));
    const other = result.removed.filter((n) => !AGENT_SWEPT.test(n));
    if (agent.length) lines.push(verb + agent.length + ' spent agent branch(es): ' + agent.join(', '));
    if (other.length) lines.push(verb + other.length + ' spent worktree(s) and branch(es): ' + other.join(', '));
    if (result.orphans && result.orphans.length) lines.push((dryRun ? 'would delete ' : 'deleted ') + result.orphans.length + ' orphaned directory(ies): ' + result.orphans.join(', '));
    for (const k of result.kept) lines.push('kept ' + k.name + ' — ' + k.why);
    for (const c of result.confirm || []) lines.push('confirm ' + c.branch + ' ' + (c.worktree || '-') + ' — 已落地、24 小時沒動，land 時問');
    return lines;
}

// The one line orient and the land report print (§4). Null when nothing is idle
// and nothing can be cleared; `kept` alone is not a reason to speak.
function worktreeLine(result, limit) {
    const clearable = result.removed.length + result.orphans.length;
    if (result.idle === 0 && clearable === 0) return null;
    return 'worktrees: ' + result.idle + ' 閒置 (' + clearable + ' 可清 — residue.js --sweep)'
        + (result.idle > limit ? ' — 超過 worktree.limit ' + limit : '');
}
```

6. 在 `scripts/residue.js`，把 `function parseArgs(argv) {...}` 的兩行本體換成：

```js
    const { values } = parseArgv({ args: argv, strict: false, allowPositionals: true, options: { root: { type: 'string' }, sweep: { type: 'boolean' }, 'dry-run': { type: 'boolean' } } });
    return { root: resolveRoot(typeof values.root === 'string' ? values.root : undefined), sweep: values.sweep === true, dryRun: values['dry-run'] === true };
```

7. 在 `scripts/residue.js` 的 `if (require.main === module) {` 區塊，把 `if (args.sweep) {...}` 那三行換成：

```js
    if (args.sweep || args.dryRun) {
        const result = sweep(args.root, { dryRun: args.dryRun });
        process.stdout.write((sweepLines(result, { dryRun: args.dryRun }).join('\n') || 'nothing to sweep') + '\n');
        process.exit(0);
    }
```

8. 在 `scripts/residue.js` 最後一行，把 `module.exports` 換成：

```js
module.exports = { scan, report, defects, emptyDirs, sizeOf, parseArgs, sweep, sweepLines, worktreeLine };
```

9. 跑本組測試與兩個逐字比對 sweep 行的 land 測試，看它們通過：

```
node --test tests/residue-sweep-gc.test.js tests/residue-sweep.test.js tests/land.test.js tests/land-branch.test.js
```

10. Commit：

```
git add scripts/residue.js tests/residue-sweep-gc.test.js
git commit -m "feat: residue sweep reports idle trees and claude/* to confirm; worktreeLine; --dry-run"
```

## Coverage

| promise | task |
|---|---|
| 新增 `lib/worktree.js` 的 `removeWorktree(root, dir, { force })`：先 `git worktree remove`，`force` 為真才帶 `--force` | Task 1 |
| `scripts/commit.js:239` 與 `scripts/land.js:350` 改用它，**不帶 `force`** | group B（2026-11-24-worktree-gc-b-callers.md） |
| 只有 sweep 對已經通過 `sweepable()` 的 worktree 帶 `force`。 | Task 2（`take()` 只在 `sweepable()` 或暫存樹滿一天之後） |
| `fk/<id8>` 分支與它的 `.fankeel/worktrees/<id8>`：registry 裡 id 以 `<id8>` 開頭的 entry 已 stood down 或不存在 | Task 2；adopt 檢查目錄是 group C（2026-11-24-worktree-gc-c-surface.md） |
| 孤兒目錄：`.fankeel/worktrees/` 底下任何沒有登記的目錄，和 `.claude/worktrees/agent-*` 一樣，兩小時沒動就刪。 | Task 2 |
| 暫存樹：登記路徑在 `os.tmpdir()` 底下、路徑本身或上層目錄名合 `^fankeel-(ab-pin|base|drive-plugin)-` 的 worktree | Task 2（沒登記的暫存目錄限縮為 `.git` 指進本 repo 者，見 Risks 與 notes） |
| 手建、不合任何樣式的（例如 `mainck`）不刪，只算進第 4 節的數字。 | Task 3（`idle` 涵蓋所有登記 worktree） |
| `git cherry` 標 `+` 的 commit，若 HEAD 的歷史裡有一筆 `作者、author date、subject` 三者相同的 commit，就當作已落地。 | Task 2（`holdsWork`） |
| 重派後的舊 worktree（新 implementer 寫出新的 author date）仍判為未落地、kept | Task 2（「a commit landed under a new author date」測試） |
| 有未提交檔的 worktree 照舊 kept，不猜它的 diff 是否已進 main。 | Task 2（`sweepable()` 在 `take()` 之前；`tests/residue-sweep.test.js:33` 照舊） |
| `residue.js` CLI 加 `--dry-run`：印 sweep 會刪與會留的清單，不刪任何東西 | Task 3 |
| `orient.js` 在有閒置或可清的 worktree 時印一行（只有活著的 session 的 worktree 時不印）：`worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)` | 字串由 Task 3 的 `worktreeLine` 產生；orient 呼叫是 group C |
| **閒置**＝registry 沒有 active entry 指著、且過了兩小時安靜期的登記 worktree。 | Task 3 |
| 新 profile 鍵 `worktree.limit`（整數，內建 `10`）。閒置數超過時，orient 那一行結尾加 `— 超過 worktree.limit <n>` | 結尾字串由 Task 3 的 `worktreeLine` 產生；鍵、land 報告與 gate 是 group C |
| sweep 是唯一刪「沒正常結束」的 worktree 的程式。建立方抓不到自己被殺（`drive.js`、`suite.js`、`tests/ab-build-verify.test.js` 都已有 finally，沒有 signal handler），只有事後掃得到。 | group C（§5，start 前 sweep）；sweep 本身是 Task 2 |
| 觸發點兩個：land 收尾（現有，`scripts/land.js:422`），以及 `task.js start` 在 `git worktree add` | group C |
| 不做：`commit.js` 失敗路徑刪 worktree（`:166-171` 刻意留給重派） | group B／C（本組不碰 commit.js、task.js） |
| sweep 自己永遠不刪 `claude/*` 分支與非 agent 的 `.claude/worktrees/<name>` | Task 3（`confirm` 只列不刪；Task 2 的孤兒掃描只認 `agent-*`） |
| 符合「已落地（cherry 或第 3 節）＋沒有 worktree 或 worktree 乾淨＋24 小時沒動」的，land 收尾時合成**一題** AskUserQuestion | 清單是 Task 3 的 `confirm`；提問是 group D（2026-11-24-worktree-gc-d-docs.md） |
| 這把已上線的承諾（`docs/90-agent/records/2026-11.md:83`「桌面 app 的 worktree 不會被碰」 | Task 3（程式不碰）；人確認是 group D |
