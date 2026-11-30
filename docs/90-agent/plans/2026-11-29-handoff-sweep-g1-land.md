---
status: design-intent
last_verified: 2026-11-29
---

# 盤點後交棒 G1 land — 撞名未追蹤檔移開、release 只跑進 git 的測試 Implementation Plan

**Goal:** `land.js merge` 在 `git merge` 前把「分支新增路徑 ∩ 主 checkout 未追蹤檔」移到 `.fankeel/build/<task>/moved-untracked/` 並列出；`land.js release` 在主 checkout HEAD 的乾淨 detached worktree 跑測試（只有 `git ls-files` 列得到的檔在那裡），`residue.js` 把沒進 git 的測試檔列為缺陷。
**Architecture:** merge 在既有的所有拒絕（worktree 未 commit、commit.format）之後、`landlog.begin` 與 `git merge` 之前呼叫新的 `moveClashing(root, at)`：`git diff --name-only -z --diff-filter=A HEAD...<branch>` 與 `git ls-files --others --exclude-standard -z` 取交集，逐檔複製再刪原檔（`.fankeel/suite.json` 的 ban 不准 land.js 用 rename），輸出 `moved untracked <path> -> <dest>`、land-log merge 列帶 `moved`。release 新增 `inCleanCheckout(tree, fn)`：照 scripts/suite.js `inCleanTree`（:435-462）的做法 `git worktree add --detach` 到 `os.tmpdir()/fankeel-base-*/tree`、用 scripts/suite.js 匯出的 `linkModules`／`unlinkModules` 接上 node_modules；測試指令仍從主 checkout 讀（package.json／suite.json），只換執行目錄；land-log 的 `tree` 仍記主 checkout（`awayProof` 讀它）。suite.json `clean: false` 照 suite.js 的慣例留在共用資料夾跑。residue.js 的 `scan` 多一個 `untrackedTests` 清單，算進 `defects`。
**Tech Stack:** Node >=22.13（package.json `engines`），CommonJS，`node:test`，git CLI。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- `'use strict'`、CommonJS、四格縮排（scripts/land.js、scripts/residue.js 現狀；tests/residue.test.js 是兩格，新測試檔照 tests/land-release.test.js 用四格）；不加任何 npm 依賴（CONTRIBUTING.md:41「no new dependency」）。
- `.fankeel/suite.json` 的 ban：`renameSync(` 只准出現在它的 allow 清單（scripts/land.js、scripts/residue.js 不在內），`writeSession(` 只准 lib/registry.js 等——新程式碼與註解都不得寫出這兩個帶左括號的字串。
- tests/land-gaps.test.js:62-63 釘住現況：scripts/land.js 必須仍含 `const tree = (wt && mainCheckout(` 這一行、lib/suite.js 不得出現 `ls-files`。本組不改 lib/suite.js，release 的那一行原樣保留（`tree` 仍是記進 land-log 的主 checkout）。
- tests/land.test.js:97-99 斷言衝突時 `res.text === 'conflict a.txt'`、:72 斷言成功時 `res.text === base + '..' + sha`：沒有移開任何檔時輸出一字不變。
- tests/land-release.test.js:112、:129、:143 的 release 輸出正則（`… in \S.*$`、`… in \S.* — land\.lock kept; fix it on main, or task\.js stuck$`、`^land\.js: no test command in \S.* — pass --command "<cmd>" — land\.lock kept$`）必須照舊通過；:120 斷言 land-log `test` 列的 `tree` realpath 等於主 checkout；:145-147 在 merge 後才寫一個**未追蹤**的 package.json 再 release——所以指令必須從主 checkout 讀、在乾淨目錄跑。
- `land.js` 不得刪除主 checkout 的未追蹤檔，只能移開（docs/90-agent/todo/land-24.md:26）；撞名檢查必須在 release 的全套測試之前（land-24.md:28）。
- 測試的暫存目錄一律從 `tests/tmp.js` 拿；用到 `land.js` 的測試在 require 前設 `process.env.CLAUDE_CONFIG_DIR`（tests/land-release.test.js:15-16）。會建 git repo 的測試名帶 `@slow`（tests/land.test.js 全檔慣例）。
- implementer 只跑自己的測試檔；全套由 parent 以 `suite.js --fast` 跑。`suite.js` 在 worktree 裡不能用（land-24.md:15），驗收用 `node --test` 直接跑。

## Risks

- 「移開」是複製後刪原檔，不是 rename（ban 見上）——Task 1——`moveAside` 在刪原檔前比對副本大小，不一致就丟例外、原檔不動，merge 回拒絕「nothing merged」；測試斷言副本內容逐字等於原檔。
- `git ls-files --others` 不帶 `--directory` 會逐檔列出未追蹤目錄底下的檔；ignored 的（node_modules 等）由 `--exclude-standard` 排除，git merge 本來就會覆寫 ignored 檔，不必移——Task 1——測試第二案放一個分支沒新增的未追蹤檔，斷言它原地不動、沒有 moved-untracked/。
- release 在乾淨 worktree 跑，`r.sha` 來自 `headOf(<乾淨目錄>)`；它與主 checkout HEAD 同一個 commit，`awayProof`（scripts/land.js:439-441）比對的是 `tree` 與 sha——Task 2——先跑 tests/land-release.test.js 全檔確認 :117 的 `sha === head` 與 :120 的 `tree` 仍過。
- scripts/suite.js 被 land.js 在函式內 require；它頂層只有 require（:93-108），`main` 由 `require.main === module` 擋住，不會在 require 時執行——Task 2——require 放在 `inCleanCheckout` 內，不放檔頭，避免 land.js 每個 verb 都載入它。
- tests/land-gaps.test.js 的 goal 1 斷言在本組落地後仍綠（那一行保留），但它的訊息「release no longer runs in the main checkout」與事實不再相符；該紀錄表第 1 列改寫成「有」是 G2 的事（它擁有 docs/90-agent/records/2026-11-28-land-test-gaps.md），證明欄可指 `tests/land-tracked-tests.test.js`——Task 2——不動 tests/land-gaps.test.js，只確認它仍過。
- land-24 是 `state: decision`，驗收有一行 `user:`（「同意 land merge 自動把主 checkout 撞名的未追蹤檔移到任務 build 資料夾」）；本組只交 `run:` 那一行的證據，`user:` 由 land 時向使用者取——Task 1——不在 plan 裡關條目（索引規定 `todo.js done` 留到 land）。

## Task 1: merge 前移開撞名的未追蹤檔

**Covers:** R16
**Components:** none

**Files:**
- Modify: `scripts/land.js` — 新增 `zlist`、`clashingUntracked`、`moveAside`、`movedLines`、`moveClashing`；`merge()` 在 `git merge` 前呼叫 `moveClashing`，輸出與 land-log 帶上移開的檔
- Read: `lib/handoff.js` — `dirFor(root, data)`（:85-91）回 `<root>/.fankeel/build/task-<stamp>`，已由 scripts/land.js:39 import
- Read: `lib/landlog.js` — `begin`／`done`／`state`（:19-110），data 是任意物件
- Read: `tests/land-release.test.js` — fixture `started()`（:74-92）照抄
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/land-untracked-clash.test.js`

**Interfaces:**
- Consumes: `dirFor(root: string, data: object) → string | null`（lib/handoff.js，既有）
- Produces: `land.js merge` 成功／衝突／失敗的輸出在原有第一行之後，每個移開的檔一行 `moved untracked <repo 相對路徑> -> <目的地絕對路徑，/ 分隔>`；land-log `merge` 的 begin 與 done 列在有移開時多一個鍵 `moved: string[]`（repo 相對路徑），沒有時不寫這個鍵

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing test.

In `tests/land-untracked-clash.test.js`, create:

```js
'use strict';

// R16 (land-24; docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4): a path
// the task branch adds that the main checkout holds untracked used to stop
// `git merge` cold — after the whole suite had run once — and nobody was there to
// move it (docs/90-agent/judgements/2026-11-29-neighbour-task-slow.md, 142 min).
// land.js merge now moves each such file to .fankeel/build/<task>/moved-untracked/
// before the merge, names it, and merges.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-clash-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const landlog = require('../lib/landlog.js');
const registry = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

// A repository whose profile opens a worktree, and a bounded task started in it.
function started() {
    const dir = tmp('fankeel-land-clash-');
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
    return { dir, wt: path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa') };
}

const merge = (dir) => land.main(['merge', '--session', A, '--root', dir]);
const mergeRow = (dir) => landlog.state(landlog.fileFor(dir, registry.readSession(dir, A))).merge;
const movedDir = (dir) => path.join(dirFor(dir, registry.readSession(dir, A)), 'moved-untracked');

test('an untracked file the branch adds is moved to moved-untracked/, named, and the merge goes in @slow', () => {
    const { dir, wt } = started();
    fs.mkdirSync(path.join(wt, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(wt, 'docs', 'todo', 'inject-8.md'), 'branch copy\n');
    git(wt, 'add', '-A');
    git(wt, 'commit', '-qm', 'docs: inject-8 on the branch');
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'docs', 'todo', 'inject-8.md'), 'main copy, never committed\n');
    const base = git(dir, 'rev-parse', 'HEAD');

    const res = merge(dir);
    assert.equal(res.code, 0, res.text);
    const lines = res.text.split('\n');
    assert.equal(lines[0], base + '..' + git(dir, 'rev-parse', 'HEAD'));
    const moved = path.join(movedDir(dir), 'docs', 'todo', 'inject-8.md');
    assert.equal(lines[1], 'moved untracked docs/todo/inject-8.md -> ' + moved.replace(/\\/g, '/'));
    assert.equal(lines.length, 2);
    // Moved, not deleted and not compared: the main copy is kept byte for byte.
    assert.equal(fs.readFileSync(moved, 'utf8'), 'main copy, never committed\n');
    assert.equal(fs.readFileSync(path.join(dir, 'docs', 'todo', 'inject-8.md'), 'utf8'), 'branch copy\n');
    const row = mergeRow(dir);
    assert.equal(row.phase, 'done');
    assert.deepEqual(row.data.moved, ['docs/todo/inject-8.md']);
});

test('an untracked file the branch does not add stays put, and the merge says only its range @slow', () => {
    const { dir, wt } = started();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\ntwo\nTHREE\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'mine\n');
    const base = git(dir, 'rev-parse', 'HEAD');

    const res = merge(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(res.text, base + '..' + git(dir, 'rev-parse', 'HEAD'));
    assert.equal(fs.readFileSync(path.join(dir, 'notes.txt'), 'utf8'), 'mine\n');
    assert.equal(fs.existsSync(movedDir(dir)), false);
    assert.equal(mergeRow(dir).data.moved, undefined);
});
```

2. Run it and watch it fail.

```sh
node --test tests/land-untracked-clash.test.js
```

Expected: the first test fails with `land.js: git merge failed: … untracked working tree files would be overwritten by merge …`; the second passes.

3. Write the implementation.

In `scripts/land.js`, directly above `function merge(root, sessionId) {`, add:

```js
// R16 (land-24; docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4): a path
// the branch adds that the main checkout holds untracked stops `git merge` cold
// ("untracked working tree files would be overwritten"), and a handed-over land
// waited 142 minutes on it (docs/90-agent/judgements/2026-11-29-neighbour-task-slow.md).
// Each such file is moved — never deleted, never compared — to
// .fankeel/build/<task>/moved-untracked/<its path>, and named. Ignored files are
// left alone: git overwrites those itself. -z, so a path git would quote reads as written.
const zlist = (r) => (r.status === 0 ? r.stdout.split('\0').filter(Boolean) : null);

function clashingUntracked(main, branch) {
    const added = zlist(run(main, ['diff', '--name-only', '-z', '--diff-filter=A', 'HEAD...' + branch]));
    if (!added || !added.length) return [];
    const untracked = new Set(zlist(run(main, ['ls-files', '--others', '--exclude-standard', '-z'])) || []);
    return added.filter((p) => untracked.has(p));
}

// Copied, and the original unlinked only once the copy reads back the same size:
// .fankeel/suite.json allows no rename in this file. A name already taken under
// moved-untracked/ gets .2, .3… so an earlier move is never overwritten.
function moveAside(main, rel, into) {
    const from = path.join(main, rel);
    const want = path.join(into, rel);
    let to = want;
    for (let i = 2; fs.existsSync(to); i++) to = want + '.' + i;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    if (fs.statSync(to).size !== fs.statSync(from).size) throw new Error('the copy at ' + to + ' is not the size of ' + rel);
    fs.unlinkSync(from);
    return to;
}

const movedLines = (moved) => moved.map((m) => 'moved untracked ' + m.path + ' -> ' + m.to.replace(/\\/g, '/'));

// { moved: [{ path, to }] }, or { refused } when a file could not be moved — the
// ones already moved are named in it, and nothing is merged.
function moveClashing(root, at) {
    const clash = clashingUntracked(at.main, at.branch);
    if (!clash.length) return { moved: [] };
    const build = dirFor(root, at.data);
    if (!build) {
        return { refused: 'land.js: untracked in ' + at.main + ' and added by ' + at.branch + ': ' + clash.join(' ')
            + ' — the task has no build directory to move them into; nothing merged' };
    }
    const into = path.join(build, 'moved-untracked');
    const moved = [];
    for (const rel of clash) {
        try {
            moved.push({ path: rel, to: moveAside(at.main, rel, into) });
        } catch (e) {
            const done = moved.length ? '\n' + movedLines(moved).join('\n') : '';
            return { refused: 'land.js: could not move ' + rel + ' out of ' + at.main + ': ' + oneLine(e.message) + ' — nothing merged' + done };
        }
    }
    return { moved };
}
```

In `scripts/land.js`, in `merge()`, replace everything from the line `const cls = at.data.class || classForRoute(at.data.route || []) || 'unknown';` to the end of the function with:

```js
    const cls = at.data.class || classForRoute(at.data.route || []) || 'unknown';
    const trailers = taskTrailers(at.data, sessionId) + '\nFankeel-Class: ' + cls;
    // R16: after every refusal above, so a refused merge has moved nothing; before
    // git merge, so git never meets them — and the suite runs only after, in release.
    const aside = moveClashing(root, at);
    if (aside.refused) return { text: aside.refused, code: 1 };
    const said = aside.moved.length ? '\n' + movedLines(aside.moved).join('\n') : '';
    const moved = aside.moved.length ? { moved: aside.moved.map((m) => m.path) } : {};
    const base = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
    landlog.begin(log, 'merge', { base, ...moved });
    // One `-m` per paragraph: git merge reads no message from stdin.
    const made = run(at.main, ['merge', '--no-ff', '--no-edit', '-m', subject, '-m', trailers, at.branch]);
    if (made.status !== 0) {
        const unmerged = run(at.main, ['diff', '--name-only', '--diff-filter=U']);
        const clashed = unmerged.status === 0 ? unmerged.stdout.split(/\r?\n/).filter(Boolean) : [];
        run(at.main, ['merge', '--abort']);
        if (clashed.length) return { text: 'conflict ' + clashed.join(' ') + said, code: 1 };
        return { text: 'land.js: git merge failed: ' + oneLine(made.stderr || made.stdout) + said, code: 1 };
    }
    const sha = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
    landlog.done(log, 'merge', { base, sha, ...moved });
    return { text: base + '..' + sha + said, code: 0 };
}
```

4. Run it and watch it pass, with the land tests that read merge's output kept green.

```sh
node --test tests/land-untracked-clash.test.js tests/land.test.js tests/land-release.test.js tests/landlog.test.js
```

Expected: every test passes.

5. Commit.

```sh
git add scripts/land.js tests/land-untracked-clash.test.js
git commit -m "land: move untracked files the branch adds aside before merging (R16)" -m "Fankeel-Req: R16"
```

## Task 2: release 只跑進了 git 的測試；residue 列出沒進 git 的測試檔

**Covers:** R17
**Components:** none

**Files:**
- Modify: `scripts/land.js` — 新增 `inCleanCheckout`；`runTests` 多一個執行目錄參數；`release()` 在乾淨 checkout 跑，suite.json `clean: false` 時留在共用資料夾；檔頭加 `os` require
- Modify: `scripts/residue.js` — `scan` 多 `untrackedTests`；`defects` 算進去；`report` 多一節
- Read: `scripts/suite.js` — 匯出的 `linkModules(tree, dir) → string[]`、`unlinkModules(links) → string[]`（:391-431, :841），與 `inCleanTree`（:435-462）的做法；不改
- Read: `lib/suite.js` — `declared(tree)` 的 `clean: false`（:186-187）、`runSuite`／`runDeclared`／`testCommand`（:150, :296, :409）；不改
- Read: `lib/report.js` — `plural`、`section`（:38, :51）
- Read: `tests/land-gaps.test.js` — :62-63 的兩條釘子，必須仍過
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/land-tracked-tests.test.js`

**Interfaces:**
- Consumes: `linkModules(tree: string, dir: string) → string[]`、`unlinkModules(links: string[]) → string[]`（scripts/suite.js，既有）；`declared(tree) → { clean?: false, daily, nightly } | null | { error }`（lib/suite.js，既有）
- Produces: `land.js release` 的綠／紅輸出在 `in <tree>` 後多 ` (tracked files only)` 或 ` (shared folder: suite.json clean: false)`；land-log `test` 列多一個鍵 `clean: boolean`；`residue.js` 的 `scan(root)` 回傳多 `untrackedTests: string[]`（repo 相對路徑，排序），`defects(result)` 把它算進去，`report` 多一節 `<n> test file(s) … not in git`

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing test.

In `tests/land-tracked-tests.test.js`, create:

```js
'use strict';

// R17 goal 1 (suite-12; docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4;
// docs/90-agent/records/2026-11-28-land-test-gaps.md class C): land.js release ran
// `tests/*.test.js` in the shared main checkout, so a neighbour's untracked test
// files turned task-20261126T170645's land 220 red. Release now runs in a clean
// detached checkout of the merged main, where only what git lists exists, and
// residue.js names every test file git does not list as a defect.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-tracked-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const landlog = require('../lib/landlog.js');
const registry = require('../lib/registry.js');
const { scan, report, defects } = require('../scripts/residue.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
const OK = "'use strict';\nrequire('node:test')('tracked and green', () => {});\n";
const STRAY = "'use strict';\nrequire('node:test')('stray', () => { throw new Error('not in git'); });\n";

// A repository with one tracked, green test under package.json's glob, a worktree
// task started in it, one commit in the worktree, and the merge done.
function merged() {
    const dir = tmp('fankeel-land-tracked-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test "tests/*.test.js"' } }) + '\n');
    fs.mkdirSync(path.join(dir, 'tests'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tests', 'ok.test.js'), OK);
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\nbuild/\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    const wt = path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa');
    fs.writeFileSync(path.join(wt, 'a.txt'), 'ONE\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    const m = land.main(['merge', '--session', A, '--root', dir]);
    assert.equal(m.code, 0, m.text);
    // A neighbour's test file, never committed, in the shared folder.
    fs.writeFileSync(path.join(dir, 'tests', 'stray.test.js'), STRAY);
    return dir;
}

const release = (dir) => land.main(['release', '--session', A, '--root', dir]);
const testRow = (dir) => landlog.state(landlog.fileFor(dir, registry.readSession(dir, A))).test;

test('release runs only what git lists: an untracked red test in the main checkout does not run @slow', () => {
    const dir = merged();
    const head = git(dir, 'rev-parse', 'HEAD');
    const res = release(dir);
    assert.equal(res.code, 0, res.text);
    assert.match(res.text, new RegExp('^land\\.js: released land\\.lock — suite green at ' + head.slice(0, 8) + ' in \\S.* \\(tracked files only\\)$'));
    const row = testRow(dir);
    assert.equal(row.data.ok, true);
    assert.equal(row.data.pass, 1);
    assert.equal(row.data.fail, 0);
    assert.equal(row.data.sha, head);
    assert.equal(row.data.clean, true);
    // The land-log still names the main checkout: awayProof compares it.
    assert.equal(fs.realpathSync(row.data.tree), fs.realpathSync(dir));
    // Nothing in the shared folder was touched, and the clean checkout is gone.
    assert.equal(fs.readFileSync(path.join(dir, 'tests', 'stray.test.js'), 'utf8'), STRAY);
    assert.equal(git(dir, 'worktree', 'list', '--porcelain').split('\n').filter((l) => l.startsWith('worktree ')).length, 2);
});

test('suite.json clean: false keeps release in the shared folder, where the untracked red test runs @slow', () => {
    const dir = merged();
    fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ clean: false }) + '\n');
    const res = release(dir);
    assert.equal(res.code, 1, res.text);
    assert.match(res.text, / \(shared folder: suite\.json clean: false\) — land\.lock kept; fix it on main, or task\.js stuck$/);
    const row = testRow(dir);
    assert.equal(row.data.ok, false);
    assert.equal(row.data.fail, 1);
    assert.equal(row.data.clean, false);
    assert.equal(landlog.readLock(dir).session, A);
});

test('residue lists every test file git does not list as a defect; ignored ones and other files are not on that list @slow', () => {
    const dir = tmp('fankeel-residue-tests-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    fs.mkdirSync(path.join(dir, 'tests'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tests', 'ok.test.js'), OK);
    fs.writeFileSync(path.join(dir, '.gitignore'), 'tests/ignored.test.js\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    assert.deepEqual(scan(dir).untrackedTests, []);

    fs.writeFileSync(path.join(dir, 'tests', 'stray.test.js'), STRAY);
    fs.mkdirSync(path.join(dir, 'ui', 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'ui', 'src', 'Shell.test.tsx'), 'export {};\n');
    fs.writeFileSync(path.join(dir, 'tests', 'ignored.test.js'), STRAY);
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'x\n');
    const result = scan(dir);
    assert.deepEqual(result.untrackedTests, ['tests/stray.test.js', 'ui/src/Shell.test.tsx']);
    assert.equal(defects(result), result.undecided.length + 2);
    const text = report(result);
    assert.match(text, /\n2 test files are not in git — a run in this folder picks them up; land runs only what git lists:\n {2}tests\/stray\.test\.js\n {2}ui\/src\/Shell\.test\.tsx\n/);
});
```

2. Run it and watch it fail.

```sh
node --test tests/land-tracked-tests.test.js
```

Expected: all three fail — the first red (the stray test ran in the main checkout), the second on the missing ` (shared folder: …)` text, the third on `untrackedTests` being undefined.

3. Write the implementation.

In `scripts/land.js`, beside the other `node:` requires at the top, add:

```js
const os = require('node:os');
```

In `scripts/land.js`, replace the whole `runTests` function and the comment above it with:

```js
// The tests of the merged main: --command, else .fankeel/suite.json's daily
// tier, else package.json's `test` — runSuite's shape, or { error }. What to run
// is read from `tree`; it runs in `dir`, a clean checkout of tree's HEAD unless
// suite.json says clean: false (R17, release below).
function runTests(tree, command, dir = tree) {
    const suite = require('../lib/suite.js');
    if (command) return suite.runSuite(dir, command);
    const decl = suite.declared(tree);
    if (decl && decl.error) return { error: decl.error };
    if (decl && decl.daily.length) return suite.runDeclared(dir, 'daily', decl.daily);
    const found = suite.testCommand(tree);
    if (found && found.error) return { error: found.error };
    if (!found) return { error: 'no test command in ' + tree + ' — pass --command "<cmd>"' };
    return suite.runSuite(dir, found);
}

// R17 goal 1 (suite-12; docs/90-agent/records/2026-11-28-land-test-gaps.md class C):
// fn(dir) in a detached worktree of tree at its HEAD, removed after — only what
// git ls-files lists is in it, so a neighbour's untracked test file in the shared
// folder cannot turn the land red. node_modules is linked in as suite.js's clean
// run does (suite-11), and the checkout sits under the temp directory as
// `fankeel-base-*`, the name residue.js --sweep takes when one is left behind.
// Returns fn's value, or { error }.
function inCleanCheckout(tree, fn) {
    const { linkModules, unlinkModules } = require('./suite.js');
    const head = run(tree, ['rev-parse', 'HEAD']);
    if (head.status !== 0) return { error: 'cannot read HEAD in ' + tree + ': ' + oneLine(head.stderr) };
    const sha = head.stdout.trim();
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-base-'));
    const dir = path.join(parent, 'tree');
    const made = run(tree, ['worktree', 'add', '--detach', '--quiet', dir, sha]);
    if (made.status !== 0) {
        fs.rmSync(parent, { recursive: true, force: true });
        return { error: 'git worktree add at ' + sha.slice(0, 8) + ' failed: ' + oneLine(made.stderr || made.stdout) };
    }
    let links = [];
    try {
        links = linkModules(tree, dir);
        return fn(dir);
    } finally {
        const stuck = unlinkModules(links);
        if (stuck.length) {
            process.stderr.write('land.js: left the clean checkout ' + dir + ' — ' + stuck.join(', ') + ' would not come off, and removing the tree through a link would empty what it points at; remove the link by hand, then git worktree remove --force ' + dir + '\n');
        } else {
            run(tree, ['worktree', 'remove', '--force', dir]);
            try { fs.rmSync(parent, { recursive: true, force: true }); } catch (e) { /* residue.js --sweep takes a fankeel-base- leftover */ }
        }
    }
}
```

In `scripts/land.js`, in `release()`, replace the lines from `const r = runTests(tree, command);` to the end of the function with (the `const tree = (wt && mainCheckout(` line above them stays exactly as it is — tests/land-gaps.test.js:62 reads it):

```js
    // R17 goal 1: the merged main's own commit, not the shared folder; `tree`
    // stays what the land-log names, since awayProof compares it with the main checkout.
    const decl = require('../lib/suite.js').declared(tree);
    const shared = Boolean(decl && decl.clean === false);
    const where = shared ? ' (shared folder: suite.json clean: false)' : ' (tracked files only)';
    const r = shared ? runTests(tree, command) : inCleanCheckout(tree, (dir) => runTests(tree, command, dir));
    if (r.error) return { text: 'land.js: ' + r.error + ' — land.lock kept', code: 1 };
    landlog.done(log, 'test', { sha: r.sha, tree, ok: r.ok === true, pass: r.pass, fail: r.fail, clean: !shared });
    const sha8 = String(r.sha || '').slice(0, 8);
    if (r.ok !== true) return { text: 'land.js: suite red at ' + sha8 + ' in ' + tree + where + ' — land.lock kept; fix it on main, or task.js stuck', code: 1 };
    landlog.dropLock(root, sessionId);
    return { text: 'land.js: released land.lock — suite green at ' + sha8 + ' in ' + tree + where, code: 0 };
}
```

In `scripts/residue.js`, directly above `function scan(root) {`, add:

```js
// R17 goal 1 (suite-12; docs/90-agent/records/2026-11-28-land-test-gaps.md class C):
// a test file git does not list. node --test's glob runs it in whatever folder
// holds it — 206 of them in the shared main checkout turned a land 220 red — so
// it is a defect of its own, by file, even where `undecided` already names it or
// its directory. Ignored files stay off it (--exclude-standard, as `undecided`).
const TEST_FILES = ['*.test.js', '*.test.cjs', '*.test.mjs', '*.test.ts', '*.test.tsx'];
```

In `scripts/residue.js`, in `scan`, replace the non-repo return line:

```js
        return { repo: false, branch: null, undecided: [], untrackedTests: [], worktrees: [], inUse: [], dirty: [], agentSpent: [], agentUnmerged: [], weight: [], empty, orphans, scratch: rootCounts(root) };
```

In `scripts/residue.js`, in `scan`, directly after the `const undecided = …` statement (it ends `.filter((rel) => !hollow.has(rel.replace(/\/$/, '')) && !collapsed.has(rel));`), add:

```js
    const untrackedTests = (git(root, ['ls-files', '--others', '--exclude-standard', '--', ...TEST_FILES]) || []).sort();
```

In `scripts/residue.js`, in `scan`, replace the final return line:

```js
    return { repo: true, branch, undecided, untrackedTests, worktrees, inUse, dirty, agentSpent, agentUnmerged, weight, empty, orphans, scratch: rootCounts(root) };
```

In `scripts/residue.js`, replace the comment above `defects` and the function with:

```js
// Only these lists fail the run (undecided, untrackedTests, worktrees, agentSpent, orphans). A command that always exits non-zero
// has an exit code that means nothing, and the weight of a build directory is a
// fact about the project rather than a fault in it.
function defects(result) {
    return result.undecided.length + (result.untrackedTests || []).length + result.worktrees.length + result.agentSpent.length + result.orphans.length;
}
```

In `scripts/residue.js`, in `report`, directly after the `undecided` section push (the one ending `+ ' nobody has decided about — not committed, not ignored:', result.undecided));`), add:

```js
        lines.push(...section(plural(result.untrackedTests.length, 'test file is', 'test files are')
            + ' not in git — a run in this folder picks them up; land runs only what git lists:', result.untrackedTests));
```

In `scripts/residue.js`, in `report`, replace the first footer line:

```js
    lines.push('', 'Undecided paths, test files not in git, merged worktrees, spent agent branches and orphaned environments are defects:');
```

4. Run it and watch it pass, with the release, land-gaps and residue tests kept green.

```sh
node --test tests/land-tracked-tests.test.js tests/land-release.test.js tests/land.test.js tests/landlog.test.js tests/land-gaps.test.js tests/residue.test.js tests/residue-inuse.test.js tests/audit-residue-sweep.test.js
```

Expected: every test passes.

5. Commit.

```sh
git add scripts/land.js scripts/residue.js tests/land-tracked-tests.test.js
git commit -m "land: release runs the merged main's tracked tests only; residue lists untracked test files (R17)" -m "Fankeel-Req: R17"
```

## Coverage

| R | promise | task |
|---|---|---|
| R16 | `scripts/land.js` merge 在 worktree 檢查之後、全套測試之前，把「分支新增路徑 ∩ 主 checkout 未追蹤檔」移到 `.fankeel/build/<task>/moved-untracked/`，不刪，輸出列路徑；`scripts/task.js` foundRefusal 在任務有 worktree 時讀 worktree 的 TODO 編號。 | Task 1（land.js 這半；foundRefusal 那半是 F1 組） |
| R17 | land 測試落差，照 docs/90-agent/records/2026-11-28-land-test-gaps.md 的四個目標：(1) release 只跑 `git ls-files` 列出的測試，`scripts/residue.js` 把沒進 git 的測試檔列為缺陷 | Task 2（目標 1；目標 2–4 是 G2 組） |
