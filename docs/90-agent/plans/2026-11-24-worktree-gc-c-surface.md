---
status: design-intent
---

# worktree gc — C surface Implementation Plan

**Goal:** 把 group A 的 `sweep` 結果接到人看得到的地方：`worktree.limit` 鍵、orient 的 `worktrees:` 行、land 報告的同一行與 kept 清單、land gate 缺行就退回、`task.js start` 開 worktree 前先 sweep、`task.js adopt` 不抄已不在的 worktree。
**Architecture:** `lib/profile.js` 多一個鍵與一個讀值 helper `worktreeLimit(values)`；`scripts/orient.js` 與 `scripts/task.js cmdLand` 都呼叫 `sweep(root, { dryRun: true })` 再交 `worktreeLine(result, limit)` 排字，只讀不寫；`cmdLand` 超過上限時把那一行記進 `d.land.worktrees`，`hooks/gate.js landGap` 照 `branch.limit` 的 `push: ask` 先例比對報告。`openWorktree` 在 `git worktree add` 前真的 sweep 一次，丟例外只印一行。
**Tech Stack:** Node ≥ 22.13（`package.json` `engines`），`node:test`，git CLI；沒有 npm 相依。
**Spec:** [2026-11-24-worktree-gc-design.md](2026-11-24-worktree-gc-design.md)
**Planned at:** 4f64050d2

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`，慣例在 `CONTRIBUTING.md`（`CONTRIBUTING.md:8`）。
- `lib/*.js` 不碰 `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`）：`worktreeLimit` 放 `lib/profile.js`，呼叫 `scripts/residue.js` 的只有 `scripts/orient.js` 與 `scripts/task.js`。
- 每個 hook 在每條路徑都 exit `0`，包括自己的錯誤（`CONTRIBUTING.md:22`）：gate 的新檢查放在 `landGap` 裡，它已經包在 `hooks/gate.js:862` 的 `try` 中。
- 每個 export 都要有 importer；新測試檔要先 `git add` 才會被 `tests/source.test.js` 看到（`CONTRIBUTING.md:24`）。
- `scripts/orient.js` 從不寫入（`scripts/orient.js:17`）：只准 `sweep(dir, { dryRun: true })`。
- `task.js down` 從不刪東西（Invariant 5，`scripts/task.js:1682-1684`）；本組不碰 `cmdDown`。
- 測試用 `tests/tmp.js` 拿暫存目錄，前綴不可合 `^fankeel-(ab-pin|base|drive-plugin)-`（group A 的暫存樹樣式），本計畫用 `fankeel-wtlimit-`、`fankeel-wtgone-`。
- 會跑 `git worktree add` 的測試名字帶 `@slow`，照 `tests/task-worktree.test.js:47`；`npm run test:fast` 以 `--test-skip-pattern=@slow` 跳過它們（`package.json` `test:fast`）。
- 實作者只跑自己的測試檔，不跑全套。
- `scripts/` 與 `lib/` 是 `'use strict';`、四格縮排。
- `worktree.limit` 的 `desc` 一字不差是 `閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立`（index `## 共用介面`）。
- `sweep` 與 `worktreeLine` 一律經模組物件呼叫（`residue.sweep(...)`、`require('./residue.js').sweep(...)`），不可解構：測試以 `--require` 預載替換 `sweep`。
- 計畫散文繁體中文，程式英文；印給人看的固定字串照 spec 原文。

## Risks

- `lib/profile.js` 多一個 KEYS 鍵後，`tests/profile-table.test.js:13`（`docs/01-guide/profile.md` 要等於重產的表）與 `tests/hook-reads-profile.test.js:43`（`docs/90-agent/reference/profile-keys.md` 每個鍵一列）會紅 — Task 1 — Task 1 在同一個 commit 裡跑 `node scripts/profile-table.js` 重產表、補 profile-keys.md 那一列，並把這兩個測試檔跑到綠，C 落地時全套不留紅。
- profile-keys.md 那一列引的 `lib/profile.js:<n>` 是改完才定的行號 — Task 1 — 用 `grep -n` 讀 `worktreeLimit` 裡讀值那一行的實際行號再寫，不照計畫估的數字；被引的行必須含 `'worktree.limit'` 字面（`tests/hook-reads-profile.test.js:36` 的 `needle()`）。
- group A 尚未落地時 `sweep` 不收 `dryRun`、沒有 `worktreeLine` 與 `idle` — Task 1、2、3 — 每個 task 開工先跑 `node -e "const r=require('./scripts/residue.js');console.log(typeof r.worktreeLine, r.sweep.length)"`，`worktreeLine` 不是 `function` 就停下回報，不自己補。
- orient 每次開 `/fankeel` 都跑一次 dryRun sweep，每條 `worktree-agent-*` 分支一次 `git cherry`，大 repo 可能慢 — Task 3 — 做完在本 repo 量 `node scripts/orient.js` 前後的耗時，超過 2 秒就把數字寫進回報。
- 既有測試若逐字比對 `task.js land` 的整份輸出，多一行會紅 — Task 3 — 先 `grep -rn "fankeel — land:" tests` 看有沒有 `assert.equal` 整份比對；新行只在 `worktreeLine` 不回 `null` 時出現，乾淨的暫存 repo 不會有。
- `--require` 預載替換的是 `require.cache` 裡同一路徑的模組；路徑大小寫不同會變成兩個模組，stub 失效 — Task 2、3 — 預載裡的路徑用 `path.join(__dirname, '..', 'scripts', 'residue.js')`，與 task.js／orient.js 的 `require('./residue.js')` 解析到同一檔。

## Task 1: `worktree.limit` 鍵與它的兩份文件

**Files:**
- Modify: `lib/profile.js:130-928` — KEYS 加 `worktree.limit`，加 `parseWorktreeLimit`、`worktreeLimit`，`parseValue` 分派，export `worktreeLimit`
- Modify: `docs/01-guide/profile.md:1-90` — `scripts/profile-table.js` 重產 PROFILE_TABLE 區塊，表後加一段 `worktree.limit` 說明，`last_verified` 改 `2026-11-24`
- Modify: `docs/90-agent/reference/profile-keys.md:61-62` — `worktree` 列下加 `worktree.limit` 一列，引 `lib/profile.js:<n>`
- Read: `scripts/residue.js` — `sweep(root, { dryRun })`、`worktreeLine(result, limit)` 的形狀（group A，見 index `## 共用介面`）
- Read: `tests/profile-branch.test.js` — free 鍵、不上 wizard 的斷言寫法
- Read: `scripts/profile-table.js` — `apply` 換掉 `<!-- PROFILE_TABLE:START -->` 與 `END` 之間的表
- Read: `tests/profile-table.test.js` — 頁面要等於重產的表（本 task 跑它）
- Read: `tests/hook-reads-profile.test.js` — 每鍵一列、讀者欄的 `path:line` 要含鍵的字面、裁定以 `一致` 開頭（本 task 跑它）
- Test: `tests/worktree-limit.test.js`

**Interfaces:**
- Consumes: `sweep(root, { now = Date.now(), dryRun = false } = {}) → { removed: string[], kept: { name: string, why: string }[], orphans: string[], confirm: { branch: string, worktree: string | null }[], idle: number }`、`worktreeLine(result, limit) → string | null`（group A，`scripts/residue.js`）
- Produces: profile 鍵 `worktree.limit`（整數 ≥ 1，內建 `10`）；`worktreeLimit(values) → number`（`lib/profile.js`，值解析不了或沒設時回 `10`）；`docs/01-guide/profile.md` 的表列與說明段、`docs/90-agent/reference/profile-keys.md` 的 `worktree.limit` 列

**Dispatch:** implementer, opus, high — 這是 architectural 類任務，`lib/profile.js` 的 `dispatch.floor` 說明把它自動抬到 opus、effort high；程式在計畫裡，重點是對齊 group A 的回傳形狀。

1. 寫失敗的測試。在 `tests/worktree-limit.test.js` 建檔：

In `tests/worktree-limit.test.js`, write:

```js
'use strict';
// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §4: worktree.limit,
// orient's worktrees: line, land's line and kept list, and the land gate.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const profile = require('../lib/profile.js');
const residue = require('../scripts/residue.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const ORIENT = path.join(ROOT, 'scripts', 'orient.js');
const RESIDUE = path.join(ROOT, 'scripts', 'residue.js');
const HOURS3 = 3 * 3600e3;

function repo() {
    const dir = tmp('fankeel-wtlimit-');
    const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8' }).trim();
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'm1']);
    return { dir, git };
}

// A preload that replaces residue.js sweep in the child process, so the line
// orient and land print is tested apart from what sweep finds.
function stub(dir, result) {
    const file = path.join(dir, 'stub-sweep.js');
    fs.writeFileSync(file, 'const r = require(' + JSON.stringify(RESIDUE) + ');\n'
        + 'r.sweep = () => (' + JSON.stringify(result) + ');\n');
    return file;
}

// Every file and directory under `dir`, then `dir` itself, set back by `ms`.
function age(dir, ms) {
    const at = new Date(Date.now() - ms);
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) age(full, ms);
        else fs.utimesSync(full, at, at);
    }
    fs.utimesSync(dir, at, at);
}

function orient(dir, pre) {
    const cfg = path.join(dir, 'cfg');
    const args = (pre ? ['--require', pre] : []).concat([ORIENT, '--root', dir]);
    return execFileSync(process.execPath, args, { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } });
}

const IDLE12 = { removed: ['worktree-agent-x'], kept: [{ name: 'mainck', why: '手建，不合任何樣式' }], orphans: [], confirm: [], idle: 12 };

test('worktree.limit is a whole number of at least 1, builtin 10, free text off the wizard', () => {
    assert.deepEqual(profile.parseValue('worktree.limit', ' 12 '), { value: 12 });
    for (const bad of ['0', '-1', '1.5', 'ten', '']) assert.equal(typeof profile.parseValue('worktree.limit', bad).error, 'string', bad);
    const got = profile.read(tmp('fankeel-wtlimit-'), null);
    assert.equal(got.values['worktree.limit'], 10);
    assert.equal(got.sources['worktree.limit'], 'builtin');
    const spec = profile.KEYS['worktree.limit'];
    assert.deepEqual(spec.values, []);
    assert.equal(spec.desc, '閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立');
    assert.equal(Object.keys(profile.WIZARD_KEYS).includes('worktree.limit'), false);
    assert.equal(profile.worktreeLimit({ 'worktree.limit': 3 }), 3);
    assert.equal(profile.worktreeLimit({ 'worktree.limit': 'x' }), 10);
    assert.equal(profile.worktreeLimit({}), 10);
});
```

2. 跑它，看它紅（`worktreeLimit` 不存在）：

```
node --test tests/worktree-limit.test.js
```

3. 寫 profile 鍵。在 `lib/profile.js` 的 KEYS 裡、`worktree:` 那一列（`lib/profile.js:135`）正下方加一列：

In `lib/profile.js`, in `KEYS` right after the `worktree` entry, add:

```js
    // docs/90-agent/plans/2026-11-24-worktree-gc-design.md §4: past this many
    // idle worktrees orient and land say so. Free text like `branch.limit`,
    // so `values` is empty and `parseWorktreeLimit` is the check.
    'worktree.limit': { values: [], builtin: 10, free: '大於等於 1 的整數，例如 `10`', desc: '閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立' },
```

4. 在 `lib/profile.js` 的 `parseInflight` 之後（`lib/profile.js:347` 那個 `}` 下面）加解析與讀值：

In `lib/profile.js`, after `parseInflight`, add:

```js
// `worktree.limit`: a whole number of at least 1. It never blocks creating a
// worktree; scripts/orient.js and scripts/task.js cmdLand compare sweep's
// idle count with it.
function parseWorktreeLimit(raw) {
    const s = String(raw === null || raw === undefined ? '' : raw).trim();
    const n = /^\d+$/.test(s) ? Number(s) : NaN;
    if (Number.isInteger(n) && n >= 1) return { value: n };
    return { error: 'worktree.limit is a whole number of at least 1, such as 10' };
}

// The limit a reader uses: the value where it parses, the builtin otherwise.
function worktreeLimit(values) {
    const raw = values ? values['worktree.limit'] : undefined;
    const p = raw === undefined || raw === null ? null : parseWorktreeLimit(raw);
    return p && p.value !== undefined ? p.value : KEYS['worktree.limit'].builtin;
}
```

5. 在 `lib/profile.js` 的 `parseValue` 裡、`if (key === 'dispatch.inflight') return parseInflight(raw);`（`lib/profile.js:621`）下一行加分派，並把 `worktreeLimit` 加進 `module.exports`（`lib/profile.js:928`，放在 `inflightOf` 後面）：

In `lib/profile.js`, in `parseValue` after the `dispatch.inflight` line, add:

```js
    if (key === 'worktree.limit') return parseWorktreeLimit(raw);
```

In `lib/profile.js`, the `module.exports` line becomes:

```js
module.exports = { KEYS, WIZARD_KEYS, PRESETS, projectFile, machineFile, configDirOf, read, profileFor, write, unset, applyPreset, suggest, wantsWorktree, dispatchFor, dispatchClause, shellWord, landClause, mockupClause, summary, parseValue, parseBranchLimit, parseBranchTheme, inflightOf, worktreeLimit, display, showLines, profileTable, profileTableMarkdown, accountLabels };
```

6. 跑它，看它綠：

```
node --test tests/worktree-limit.test.js
```

7. 重產 profile 指南的表（`tests/profile-table.test.js:13` 要頁面等於重產結果，表內不手改）：

```
node scripts/profile-table.js
```

印 `docs/01-guide/profile.md written.`。

In `docs/01-guide/profile.md`, the script writes this row under the `worktree` row (by the script, never by hand):

```markdown
| `worktree.limit` | 閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立 | 大於等於 1 的整數，例如 `10`；內建 `10` | 不設，維持內建 |
```

8. 補 profile 指南的說明段與日期。

In `docs/01-guide/profile.md`, the front matter line `last_verified: 2026-11-19` becomes:

```markdown
last_verified: 2026-11-24
```

In `docs/01-guide/profile.md`, after `<!-- PROFILE_TABLE:END -->` and its blank line, before the `preanswer.rules` paragraph, add (followed by one blank line):

```markdown
`worktree.limit` 是閒置 worktree 的提醒門檻，內建 `10`，值是大於等於 1 的整數。閒置指的是已登記、沒有進行中的任務指著、而且兩小時沒動的 worktree。開 `/fankeel` 時 orient 印一行 `worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)`；閒置數超過門檻，這行結尾多 `— 超過 worktree.limit <n>`。`task.js land` 也印同一行，超過時再逐行列出留下的 worktree 與原因，land gate 要報告帶著這一行才放行。它從不擋開新的 worktree。想先看會清掉哪些，跑 `node <plugin>/scripts/residue.js --dry-run`；要清就跑 `--sweep`。例：`node <plugin>/scripts/task.js profile set worktree.limit 20`。
```

9. 補 profile-keys.md 的一列。先讀 `worktreeLimit` 讀值那一行的行號：

```
grep -n "values['worktree.limit']" lib/profile.js
```

In `docs/90-agent/reference/profile-keys.md`, right after the `worktree` row (`docs/90-agent/reference/profile-keys.md:61`), add, with `<n>` the number grep printed:

```markdown
| `worktree.limit` | `lib/profile.js:<n>` | orient 的 `worktrees:` 行與 land 報告在閒置數超過時加 `— 超過 worktree.limit <n>`，land gate 要報告帶那一行；`scripts/orient.js` 的 `worktreeState` 與 `scripts/task.js` 的 `cmdLand` 經 `worktreeLimit` 讀值 | 一致：只提醒、不擋建立，沒有 hook 在建立時該讀它 |
```

10. 跑兩個文件測試與本 task 的測試，三個檔都要綠：

```
node --test tests/profile-table.test.js tests/hook-reads-profile.test.js tests/worktree-limit.test.js
```

11. `git add tests/worktree-limit.test.js lib/profile.js docs/01-guide/profile.md docs/90-agent/reference/profile-keys.md` 並 commit：`feat: worktree.limit key, its guide row and its profile-keys row`。

## Task 2: start 前 sweep、adopt 不抄已不在的 worktree

**Files:**
- Modify: `scripts/task.js:731-813` — `cmdStart` 收 `openWorktree` 回來的 `sweepNote` 並印出
- Modify: `scripts/task.js:1519-1536` — `openWorktree` 在 `git worktree add` 前呼叫 `sweep`，丟例外只回一行
- Modify: `scripts/task.js:1800-1880` — `cmdAdopt` 抄 `worktree` 前檢查目錄，不在就印 `worktree: <path> 已不在，沒接`
- Read: `scripts/residue.js` — `sweep(root)`（group A）
- Read: `tests/task-worktree.test.js` — `repo()`、`run()` 的寫法
- Test: `tests/adopt-worktree-gone.test.js`

**Interfaces:**
- Consumes: `sweep(root, { now = Date.now(), dryRun = false } = {}) → { removed, kept, orphans, confirm, idle }`（group A，`scripts/residue.js`；這裡只看它有沒有丟例外）
- Produces: `openWorktree(root, repo, id) → { worktree: { path, branch }, sweepNote: string | null } | { error: string, sweepNote: string | null }`（`scripts/task.js` 內部）；start 輸出行 `  worktree: sweep failed — <message 第一行>`；adopt 輸出行 `  worktree: <path> 已不在，沒接`

**Dispatch:** implementer, opus, high — architectural 類的 floor（見 Task 1）；三處小改都在 2471 行的 `scripts/task.js`，要照行號找準位置。

1. 寫失敗的測試。在 `tests/adopt-worktree-gone.test.js` 建檔：

In `tests/adopt-worktree-gone.test.js`, write:

```js
'use strict';
// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §2 and §5: task.js
// start sweeps before git worktree add, a sweep that throws only prints, and
// adopt carries a worktree only while its directory is there.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const RESIDUE = path.join(__dirname, '..', 'scripts', 'residue.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const WT = { path: '.fankeel/worktrees/aaaaaaaa', branch: 'fk/aaaaaaaa' };
const EMPTY = '{ removed: [], kept: [], orphans: [], confirm: [], idle: 0 }';

function git(dir, args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

function repo(profile) {
    const dir = tmp('fankeel-wtgone-');
    git(dir, ['init', '-q']);
    git(dir, ['config', 'user.email', 'test@example.invalid']);
    git(dir, ['config', 'user.name', 'test']);
    git(dir, ['config', 'commit.gpgsign', 'false']);
    fs.writeFileSync(path.join(dir, 'kept.js'), 'one\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\n');
    if (profile) fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify(profile) + '\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'base']);
    return dir;
}

function run(dir, args, pre) {
    const cfg = path.join(dir, 'cfg');
    const argv = (pre ? ['--require', pre] : []).concat([SCRIPT, ...args, '--root', dir, '--claude-dir', cfg]);
    try {
        return { out: execFileSync(process.execPath, argv, { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

// A preload holding `body`, run with `r` bound to scripts/residue.js. It sits
// in a scratch directory of its own, outside the repository under test.
function stub(body) {
    const file = path.join(tmp('fankeel-wtgone-'), 'stub-sweep.js');
    fs.writeFileSync(file, 'const fs = require("node:fs");\nconst path = require("node:path");\n'
        + 'const r = require(' + JSON.stringify(RESIDUE) + ');\n' + body + '\n');
    return file;
}

const real = (p) => fs.realpathSync.native(p).toLowerCase();

test('start runs sweep on the project repository before git worktree add @slow', () => {
    const dir = repo({ worktree: 'true' });
    const marker = path.join(tmp('fankeel-wtgone-'), 'swept.json');
    const pre = stub('r.sweep = (root) => { fs.writeFileSync(' + JSON.stringify(marker)
        + ', JSON.stringify({ root, before: fs.existsSync(path.join(root, ".fankeel", "worktrees", "aaaaaaaa")) })); return ' + EMPTY + '; };');
    const { out, code } = run(dir, ['start', '--session', A, '--task', 'own tree'], pre);
    assert.equal(code, 0, out);
    const seen = JSON.parse(fs.readFileSync(marker, 'utf8'));
    assert.equal(real(seen.root), real(dir));
    assert.equal(seen.before, false, 'sweep ran after the worktree was added');
    assert.deepEqual(registry.readSession(dir, A).worktree, WT);
    assert.doesNotMatch(out, /sweep failed/);
});

test('a sweep that throws at start only prints; the worktree still opens @slow', () => {
    const dir = repo({ worktree: 'true' });
    const pre = stub('r.sweep = () => { throw new Error("stub sweep threw\\nsecond line"); };');
    const { out, code } = run(dir, ['start', '--session', A, '--task', 'own tree'], pre);
    assert.equal(code, 0, out);
    assert.deepEqual(registry.readSession(dir, A).worktree, WT);
    assert.match(out, /^  worktree: sweep failed — stub sweep threw$/m);
});

test('a start that opens no worktree does not sweep', () => {
    const dir = repo(null);
    const marker = path.join(tmp('fankeel-wtgone-'), 'swept.json');
    const pre = stub('r.sweep = () => { fs.writeFileSync(' + JSON.stringify(marker) + ', "x"); return ' + EMPTY + '; };');
    assert.equal(run(dir, ['start', '--session', A, '--task', 'shared tree'], pre).code, 0);
    assert.equal(fs.existsSync(marker), false);
});

test('adopt does not carry a worktree whose directory is gone, and says so @slow', () => {
    const dir = repo({ worktree: 'true' });
    assert.equal(run(dir, ['start', '--session', A, '--task', 'own tree']).code, 0);
    git(dir, ['worktree', 'remove', '--force', WT.path]);
    const { code, out } = run(dir, ['adopt', A, '--session', B]);
    assert.equal(code, 0, out);
    assert.equal(registry.readSession(dir, B).worktree, undefined);
    assert.match(out, /^  worktree: \.fankeel\/worktrees\/aaaaaaaa 已不在，沒接$/m);
});

test('adopt still carries a worktree whose directory is there @slow', () => {
    const dir = repo({ worktree: 'true' });
    assert.equal(run(dir, ['start', '--session', A, '--task', 'own tree']).code, 0);
    const { code, out } = run(dir, ['adopt', A, '--session', B]);
    assert.equal(code, 0, out);
    assert.deepEqual(registry.readSession(dir, B).worktree, WT);
    assert.doesNotMatch(out, /已不在/);
});
```

2. 跑它，看它紅：

```
node --test tests/adopt-worktree-gone.test.js
```

3. 改 `openWorktree`。`scripts/task.js:1519-1536` 整個函式換成下面這版（註解保留、補一段）：

In `scripts/task.js`, replace `openWorktree` with:

```js
// `git worktree add -b fk/<id8> .fankeel/worktrees/<id8>` in the project's
// repository, with `worktrees/` in its `.fankeel/.gitignore` first so the main
// tree's `git status` and a Grep never see the checkout. `path` is kept
// relative to the registry root, forward slashes, the way every claim is.
// A refusal comes back as git's first line, never as a throw.
//
// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §5: residue.js sweep
// runs first, so what earlier tasks left behind goes before another tree is
// added. A sweep that throws is said in `sweepNote` and never stops the start.
function openWorktree(root, repo, id) {
    const id8 = id.slice(0, 8);
    const rel = '.fankeel/worktrees/' + id8;
    const branch = 'fk/' + id8;
    let sweepNote = null;
    try {
        require('./residue.js').sweep(repo);
    } catch (e) {
        sweepNote = 'worktree: sweep failed — ' + (String((e && e.message) || e).trim().split(/\r?\n/)[0] || 'no message');
    }
    try {
        registry.ensureIgnored(repo, ['worktrees/']);
        execFileSync('git', ['worktree', 'add', '-b', branch, rel], { windowsHide: true, cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
        const said = String((e && e.stderr) || (e && e.message) || '').trim().split(/\r?\n/)[0];
        return { error: said || 'git worktree add failed', sweepNote };
    }
    return { worktree: { path: posix(path.relative(root, path.join(repo, rel))), branch }, sweepNote };
}
```

4. 改 `cmdStart`。`scripts/task.js:733` 的 `let worktreeNote = null;` 下一行加 `let sweepNote = null;`；`scripts/task.js:742-744` 換成：

In `scripts/task.js`, in `cmdStart`, the `openWorktree` call becomes:

```js
            const made = openWorktree(root, projectRootFor(root, opts), id);
            sweepNote = made.sweepNote;
            if (made.worktree) data.worktree = made.worktree;
            else worktreeNote = 'worktree: not opened — ' + made.error;
```

In `scripts/task.js`, under `let worktreeNote = null;`, add:

```js
    let sweepNote = null;
```

In `scripts/task.js`, after `if (worktreeNote) lines.push('  ' + worktreeNote);` (`scripts/task.js:813`), add:

```js
    if (sweepNote) lines.push('  ' + sweepNote);
```

5. 改 `cmdAdopt`。`scripts/task.js:1805` 的 `if (source.worktree) data.worktree = source.worktree;` 換成：

In `scripts/task.js`, in `cmdAdopt`, replace the `source.worktree` line with:

```js
    // docs/90-agent/plans/2026-11-24-worktree-gc-design.md §2: residue.js sweep
    // may have removed a stood-down task's checkout and writes no entry
    // (Invariant 1), so the field crosses only while the directory is there.
    let worktreeGone = null;
    if (source.worktree) {
        const wt = typeof source.worktree.path === 'string' ? source.worktree.path : '';
        if (wt && fs.existsSync(path.resolve(root, wt))) data.worktree = source.worktree;
        else worktreeGone = 'worktree: ' + (wt || '(no path)') + ' 已不在，沒接';
    }
```

In `scripts/task.js`, in `cmdAdopt` after `lines.push('  ' + from + ' is now stood down.');` (`scripts/task.js:1879`), add:

```js
    if (worktreeGone) lines.push('  ' + worktreeGone);
```

6. 跑它，看它綠，並確認舊的 worktree 測試照綠：

```
node --test tests/adopt-worktree-gone.test.js tests/task-worktree.test.js
```

7. `git add tests/adopt-worktree-gone.test.js scripts/task.js` 並 commit：`feat: start sweeps before git worktree add; adopt skips a worktree that is gone`。

## Task 3: orient 與 land 的 `worktrees:` 行、land gate 退回

**Files:**
- Modify: `scripts/orient.js:140-750` — 兩個 require 與 `worktreeState(dir, configDir)`，`scan` 的 `row()` 帶 `worktrees`，`report` 在單一目標時印那一行
- Modify: `scripts/task.js:2120-2185` — `cmdLand` 跑 dryRun sweep，印行與 kept 清單，超過上限記 `d.land.worktrees`（行號量自 Task 2 之前；Task 2 在 `cmdLand` 上方加約 20 行，之後約 +20；步驟以文字錨定）
- Modify: `hooks/gate.js:552-579` — `landGap` 在 `land.worktrees` 有記時要報告帶那一行
- Read: `lib/tracked.js` — `isRepo`（orient 用）
- Read: `lib/profile.js` — `worktreeLimit(values)`（Task 1）
- Read: `scripts/residue.js` — `sweep`、`worktreeLine`（group A）
- Read: `lib/handoff.js` — `handoffPath`
- Read: `tests/plain-fixture.js` — gate 測試要的 `plain`
- Read: `tests/task-land-stay.test.js` — `landSession`、`askLand` 的寫法
- Test: `tests/worktree-limit.test.js`

**Interfaces:**
- Consumes: `worktreeLimit(values) → number`（Task 1，`lib/profile.js`）；`sweep(root, { dryRun: true })`、`worktreeLine(result, limit) → string | null`（group A）
- Produces: orient 輸出一行 `worktreeLine` 的回傳（單一目標、是 git repo、有話說時）；land 記錄欄位 `d.land.worktrees = { idle: number, limit: number, line: string }`，只在 `idle > limit` 時寫；land 輸出 `worktreeLine` 那一行，超過上限時每個 kept 一行 `  kept <name> — <why>`；讀不到時一行 `worktrees: not read — <message>`；gate 拒絕訊息含 `past worktree.limit <limit>` 與那一行原文

**Dispatch:** implementer, opus, high — architectural 類的 floor（見 Task 1）；gate 的退回要和 `branch.limit` 先例（`hooks/gate.js:563-568`）同一種形狀。

1. 寫失敗的測試。接在 `tests/worktree-limit.test.js` 檔尾（orient 三條、land 三條；`stub`、`age`、`orient`、`IDLE12` 是 Task 1 建檔時已寫好的）：

In `tests/worktree-limit.test.js`, append:

```js
test('orient prints sweep\'s worktrees: line, with the worktree.limit tail past the limit', () => {
    const { dir } = repo();
    const pre = stub(dir, IDLE12);
    const over = orient(dir, pre);
    assert.ok(over.split(/\r?\n/).includes(residue.worktreeLine(IDLE12, 10)), over);
    assert.match(over, /— 超過 worktree\.limit 10$/m);
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'worktree.limit': 20 }));
    const under = orient(dir, pre);
    assert.ok(under.split(/\r?\n/).includes(residue.worktreeLine(IDLE12, 20)), under);
    assert.doesNotMatch(under, /超過 worktree\.limit/);
});

test('orient prints no worktrees: line when sweep has nothing to say', () => {
    const { dir } = repo();
    const out = orient(dir, stub(dir, { removed: [], kept: [], orphans: [], confirm: [], idle: 0 }));
    assert.doesNotMatch(out, /^worktrees: /m);
});

test('orient\'s 可清 count is the same dryRun\'s list length, and orient deletes nothing', () => {
    const { dir } = repo();
    const orphan = path.join(dir, '.fankeel', 'worktrees', 'deadbeef');
    fs.mkdirSync(orphan, { recursive: true });
    fs.writeFileSync(path.join(orphan, 'left.txt'), 'x\n');
    age(orphan, HOURS3);
    const out = orient(dir);
    const m = /^worktrees: (\d+) 閒置 \((\d+) 可清 — residue\.js --sweep\)/m.exec(out);
    assert.ok(m, out);
    const dry = residue.sweep(dir, { dryRun: true });
    assert.equal(Number(m[2]), dry.removed.length + dry.orphans.length);
    assert.ok(dry.orphans.length >= 1, JSON.stringify(dry));
    assert.ok(fs.existsSync(path.join(orphan, 'left.txt')), 'orient deleted the orphan');
});

const registry = require('../lib/registry.js');
const { handoffPath } = require('../lib/handoff.js');
const PLAIN = require('./plain-fixture.js');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const GATE = path.join(ROOT, 'hooks', 'gate.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function task(dir, args, pre) {
    const cfg = path.join(dir, 'cfg');
    const argv = (pre ? ['--require', pre] : []).concat([TASK, ...args, '--root', dir, '--claude-dir', cfg]);
    try {
        return { out: execFileSync(process.execPath, argv, { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

test('past worktree.limit, land prints the worktrees: line and every kept, and records them', () => {
    const { dir } = repo();
    assert.equal(task(dir, ['profile', 'set', 'worktree.limit', '1']).code, 0);
    assert.equal(task(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    const result = { ...IDLE12, idle: 2 };
    const out = task(dir, ['land', 'merge', '--session', A], stub(dir, result));
    assert.equal(out.code, 0, out.out);
    const line = residue.worktreeLine(result, 1);
    const lines = out.out.split(/\r?\n/);
    assert.ok(lines.includes(line), out.out);
    assert.ok(lines.includes('  kept mainck — 手建，不合任何樣式'), out.out);
    assert.deepEqual(registry.readSession(dir, A).land.worktrees, { idle: 2, limit: 1, line });
});

test('under worktree.limit, land prints the line alone and records no worktrees field', () => {
    const { dir } = repo();
    assert.equal(task(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    const result = { ...IDLE12, idle: 2 };
    const out = task(dir, ['land', 'merge', '--session', A], stub(dir, result));
    assert.equal(out.code, 0, out.out);
    assert.ok(out.out.split(/\r?\n/).includes(residue.worktreeLine(result, 10)), out.out);
    assert.doesNotMatch(out.out, /^  kept /m);
    assert.equal(registry.readSession(dir, A).land.worktrees, undefined);
});

const LAND_GATE = [{ question: 'Land -> 收工 | fankeel : t，收工？', header: 'Land→收工', multiSelect: false,
    options: [{ label: 'Wrap up — 收工 (Recommended)', description: 'a' }, { label: 'Stay in Land', description: 'b' }, { label: '暫停', description: 'c' }] }];
function landSession(land, lines) {
    const root = tmp('fankeel-wtlimit-');
    const data = { task: 't', stage: 'land', route: ['survey', 'build', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), land };
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', A + '.json'), JSON.stringify(data) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'land' }));
    const file = handoffPath(root, data, 'land');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const TICKS = '`'.repeat(3);
    fs.writeFileSync(file, '# land\n\n' + lines.join('\n') + '\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: LAND_GATE, next: 'n' }) + '\n' + TICKS + '\n');
    return root;
}
function askLand(root) {
    const out = execFileSync(process.execPath, [GATE], {
        input: JSON.stringify({ session_id: A, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions: JSON.parse(JSON.stringify(LAND_GATE)) } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out).hookSpecificOutput || {} : {};
}

test('past worktree.limit, the land gate wants the worktrees: line in the report', () => {
    const line = residue.worktreeLine({ ...IDLE12, idle: 2 }, 1);
    const land = { integration: 'merge', at: '2026-11-24T00:00:00.000Z', worktrees: { idle: 2, limit: 1, line } };
    const bare = askLand(landSession(land, []));
    assert.equal(bare.permissionDecision, 'deny');
    assert.match(bare.permissionDecisionReason, /past worktree\.limit 1/);
    assert.ok(bare.permissionDecisionReason.includes(line), bare.permissionDecisionReason);
    const ok = askLand(landSession(land, [line, '  kept mainck — 手建，不合任何樣式']));
    assert.notEqual(ok.permissionDecision, 'deny', ok.permissionDecisionReason);
    const none = askLand(landSession({ integration: 'merge', at: '2026-11-24T00:00:00.000Z' }, []));
    assert.notEqual(none.permissionDecision, 'deny', none.permissionDecisionReason);
});
```

2. 跑它，看新加的紅（orient 沒有那一行、land 沒有那一行與 kept、gate 不退回；「沒話說就不印」那條在改之前就綠）：

```
node --test tests/worktree-limit.test.js
```

3. 寫 orient。在 `scripts/orient.js` 的 `recent()` 之前（`scripts/orient.js:142` 的註解上方）加兩個 require 與 `worktreeState`；require 放這裡而不放檔頭，讓改動留在 `scripts/orient.js:140-750` 之內，`residue` 不解構：

In `scripts/orient.js`, before `function recent(dir, n)`, add:

```js
// Called through the module object, never destructured: a test preload
// replaces `sweep` on it.
const residue = require('./residue.js');
const profileLib = require('../lib/profile.js');

// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §4: how many
// registered worktrees sit idle and how many `residue.js --sweep` would clear,
// from sweep's dryRun — this file deletes nothing. The line, or null outside a
// repository, when there is nothing to say, or when it could not be read.
function worktreeState(dir, configDir) {
    if (!isRepo(dir)) return null;
    try {
        const result = residue.sweep(dir, { dryRun: true });
        const limit = profileLib.worktreeLimit(profileLib.read(dir, configDir).values);
        return residue.worktreeLine(result, limit);
    } catch (e) {
        return null;
    }
}
```

4. 在 `scripts/orient.js` 的 `scan()` 裡，`row` 物件（`scripts/orient.js:417-427`）的 `map:` 那一行下面加一欄：

In `scripts/orient.js`, in `scan()`'s `row`, after the `map:` field, add:

```js
        worktrees: t.exists && deep ? worktreeState(t.full, configDir) : null,
```

5. 在 `scripts/orient.js` 的 `report()` 裡，`if (found.length === 1)` 區塊內、印 todo block 的 `if (todo) { ... }`（`scripts/orient.js:743-746`）之後加：

In `scripts/orient.js`, in `report()` after the `if (todo) { ... }` block, add:

```js
        if (one.worktrees) {
            lines.push('');
            lines.push(one.worktrees);
        }
```

6. 改 `cmdLand` 的讀取。`scripts/task.js:2122`（Task 2 之前的行號，之後約 +20；以文字錨定）`const merged = mergedFiles(root, current, projectRoot);` 下一行加（鎖外讀，和 `merged` 同理；`g` 為 null 表示不是 git repo，不讀）：

In `scripts/task.js`, in `cmdLand` after `const merged = mergedFiles(root, current, projectRoot);`, add:

```js
    // docs/90-agent/plans/2026-11-24-worktree-gc-design.md §4: the idle count
    // against worktree.limit, read the way orient reads it — dryRun, nothing
    // deleted here; land.js clean is what sweeps. Said, never blocking.
    let wt = null;
    if (g) {
        try {
            const residue = require('./residue.js');
            const result = residue.sweep(projectRoot, { dryRun: true });
            const limit = profile.worktreeLimit(valuesOfRecord(root, current, opts));
            const line = residue.worktreeLine(result, limit);
            if (line) wt = { line, limit, idle: result.idle, kept: result.idle > limit ? result.kept : [] };
        } catch (e) {
            wt = { error: String((e && e.message) || e).trim().split(/\r?\n/)[0] || 'no message' };
        }
    }
```

7. 在同一個 `registry.update` 回呼裡、`if (g) land.gap = ...`（`scripts/task.js:2130`，Task 2 之前的行號，之後約 +20；以文字錨定）下一行加：

In `scripts/task.js`, in `cmdLand`'s `registry.update` callback after the `land.gap` line, add:

```js
        if (wt && wt.line && wt.idle > wt.limit) land.worktrees = { idle: wt.idle, limit: wt.limit, line: wt.line };
```

8. 在 `cmdLand` 的 `const said = ...`（`scripts/task.js:2180`，Task 2 之前的行號，之後約 +20；以文字錨定）之前加排字，並把 `+ worktrees` 接在 `return` 的 `+ distance` 後面：

In `scripts/task.js`, in `cmdLand` before `const said =`, add:

```js
    // The line a land report copies; past the limit each kept worktree and why,
    // and hooks/gate.js landGap asks for the line (as branch.limit's push: ask).
    let worktrees = '';
    if (wt && wt.error) worktrees = NL + 'worktrees: not read — ' + wt.error;
    else if (wt) worktrees = NL + wt.line + wt.kept.map((k) => NL + '  kept ' + k.name + ' — ' + k.why).join('');
```

In `scripts/task.js`, `cmdLand`'s last line becomes:

```js
    return 'fankeel — land: ' + said + (opts.push === true ? ', push' : opts.push === false ? ', no push' : '') + reds + asBase + swept + closing + waiting + distance + worktrees;
```

9. 改 gate。`hooks/gate.js` 的 `landGap` 裡、`if (!land) return ...;`（`hooks/gate.js:557`）之後、`if (!land.gap) return null;` 之前加：

In `hooks/gate.js`, in `landGap` between the `!land` return and the `!land.gap` return, add:

```js
    // worktree-gc design §4: past worktree.limit `task.js land` recorded the
    // `worktrees:` line it printed, and the report carries it word for word,
    // as the push: ask line past branch.limit does below.
    const wt = land.worktrees && typeof land.worktrees.line === 'string' ? land.worktrees.line.trim() : '';
    if (wt) {
        let body = '';
        try { body = fs.readFileSync(file, 'utf8').replace(GATE_BLOCK, ''); } catch (e) { /* no report: reportMissing says so */ }
        if (!body.split(/\r?\n/).some((l) => l.trim() === wt)) {
            return 'fankeel: this land gate cannot go out — past worktree.limit ' + land.worktrees.limit + ', `task.js land` printed `' + wt + '` and the report does not carry it.'
                + ' SendMessage the stage agent to copy that line and the `kept` lines under it into ' + file + ' above the gate block, and ask again when it returns the path.';
        }
    }
```

10. 跑它，看它綠，並確認 land 與 gate 的舊測試照綠：

```
node --test tests/worktree-limit.test.js tests/task-land-stay.test.js
```

11. 量 orient 耗時（Risks 第三條），然後 `git add tests/worktree-limit.test.js scripts/orient.js scripts/task.js hooks/gate.js` 並 commit：`feat: orient and land print the worktrees: line; the land gate asks for it past worktree.limit`。

## Coverage

| promise | task |
|---|---|
| 新增 `lib/worktree.js` 的 `removeWorktree(root, dir, { force })`：先 `git worktree remove`，`force` 為真才帶 `--force` | group A |
| `scripts/commit.js:239` 與 `scripts/land.js:350` 改用它，**不帶 `force`**：git 拒絕髒樹的那一層保護照舊 | group B |
| 只有 sweep 對已經通過 `sweepable()` 的 worktree 帶 `force`。 | group A |
| `fk/<id8>` 分支與它的 `.fankeel/worktrees/<id8>`：registry 裡 id 以 `<id8>` 開頭的 entry 已 stood down 或不存在 | group A 刪除；adopt 抄 `worktree` 前檢查目錄、印 `worktree: <path> 已不在，沒接` 是 Task 2 |
| 孤兒目錄：`.fankeel/worktrees/` 底下任何沒有登記的目錄，和 `.claude/worktrees/agent-*` 一樣，兩小時沒動就刪。 | group A（Task 3 的 orient 測試用它） |
| 暫存樹：登記路徑在 `os.tmpdir()` 底下、路徑本身或上層目錄名合 `^fankeel-(ab-pin|base|drive-plugin)-` 的 worktree | group A |
| 手建、不合任何樣式的（例如 `mainck`）不刪，只算進第 4 節的數字。 | group A（不刪）；數字由 Task 3（orient 與 land）印 |
| `git cherry` 標 `+` 的 commit，若 HEAD 的歷史裡有一筆 `作者、author date、subject` 三者相同的 commit，就當作已落地。 | group A |
| 重派後的舊 worktree（新 implementer 寫出新的 author date）仍判為未落地、kept；它們靠第 4 節的提醒交到人手上，不猜。 | group A；提醒是 Task 3 |
| 有未提交檔的 worktree 照舊 kept，不猜它的 diff 是否已進 main。 | group A |
| `residue.js` CLI 加 `--dry-run`：印 sweep 會刪與會留的清單，不刪任何東西，背後是 `sweep(root, { dryRun: true })`。 | group A |
| `orient.js` 在有閒置或可清的 worktree 時印一行（只有活著的 session 的 worktree 時不印）：`worktrees: <閒置數> 閒置 (<可清數> 可清 — residue.js --sweep)`。orient 從不寫入（`scripts/orient.js:17`），只印數字。 | Task 3 |
| **閒置**＝registry 沒有 active entry 指著、且過了兩小時安靜期的登記 worktree。 | group A（`sweep` 的 `idle`）；Task 3 只拿它比 `worktree.limit` |
| 新 profile 鍵 `worktree.limit`（整數，內建 `10`）。閒置數超過時，orient 那一行結尾加 `— 超過 worktree.limit <n>`，land 報告也印同一行並列出每個 kept 與原因 | Task 1（鍵、`docs/01-guide/profile.md` 的表與說明、`docs/90-agent/reference/profile-keys.md` 的列）、Task 3（orient 行、land 行與 kept、gate 退回）；不擋建立：三個 task 都不碰任何建立路徑 |
| sweep 是唯一刪「沒正常結束」的 worktree 的程式。建立方抓不到自己被殺（`drive.js`、`suite.js`、`tests/ab-build-verify.test.js` 都已有 finally，沒有 signal handler），只有事後掃得到。 | group A；Task 2 讓 start 也觸發它 |
| 觸發點兩個：land 收尾（現有，`scripts/land.js:422`），以及 `task.js start` 在 `git worktree add`（`scripts/task.js:1530`）之前。start 時 sweep 失敗只印訊息、不擋 start | Task 2（start）；land 那一處已存在 |
| 不做：`commit.js` 失敗路徑刪 worktree（`:166-171` 刻意留給重派）、`task.js down` 刪 `fk/<id8>` | Task 2 — 只動 `cmdStart`、`openWorktree`、`cmdAdopt`，`cmdDown` 與 `commit.js` 不碰 |
| sweep 自己永遠不刪 `claude/*` 分支與非 agent 的 `.claude/worktrees/<name>` | group A |
| 符合「已落地（cherry 或第 3 節）＋沒有 worktree 或 worktree 乾淨＋24 小時沒動」的，land 收尾時合成**一題** AskUserQuestion | group A（`confirm` 清單）、group D（land 的提問） |
| 這把已上線的承諾（`docs/90-agent/records/2026-11.md:83`「桌面 app 的 worktree 不會被碰」 | group D |
