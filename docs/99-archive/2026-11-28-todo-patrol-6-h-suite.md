---
status: design-intent
---

# 對照組跳過算通過與 land 測試落差 Implementation Plan

**Goal:** 對照組與乾淨副本接上本機的 node_modules，讓 main 上也紅的 vitest 測試在對照組也紅；接不上時把它標成 not run at base；並寫出過去每次 land 測試紅的盤點表。
**Architecture:** `scripts/suite.js` 的 `inCleanTree` 在建好暫存 worktree 後，把來源樹頂層與下一層（旁邊有 package.json 的目錄）的 `node_modules` 以目錄連結（Windows junction）接進去，跑完先拆連結再移除 worktree，所以移除不會穿過連結刪到真的套件。`--baseline` 另把對照組跳過的測試名存在 suite.json 旁的 `suite-base-skipped.json`，`--baseline` 的那行與被拒的 `--check` 把「這裡紅、base 跳過」的名字列成 not run at base。盤點表是一頁 report，資料取自各任務的 land-log.jsonl 與 land.md。
**Tech Stack:** Node >=22.13（package.json `engines`），CommonJS、`node:test`，無任何 dependency；git worktree；`fs.symlinkSync(target, path, 'junction')`（type 只在 Windows 生效）。
**Spec:** [../../../.fankeel/build/task-20261127T172551/design.md](../../../.fankeel/build/task-20261127T172551/design.md) — 本組規格是 docs/90-agent/todo/suite-11.md 與 suite-12.md 的「完成條件：」（index 第 11 行）。
**Planned at:** 6e48f8f3a

## Global Constraints

- 沒有 CLAUDE.md；慣例在 CONTRIBUTING.md：`lib/*.js` 不碰 `scripts/`；`scripts/*.js` 是 lib 之上的薄包裝；每個 export 的名字都要有人 import（tests/source.test.js:144 `every exported name is imported by something`）；新檔要先 `git add` 才看得到。
- 4 格縮排、`'use strict';`、單引號、`require('node:…')`，同 scripts/suite.js:1-2。
- 測試用 `node --test`；暫存目錄一律由 `tests/tmp.js` 給（它在檔案結束時清掉）；花 10 秒以上的測試名字帶 `@slow`（docs/01-guide/development.md:27），`test:fast` 以 `--test-skip-pattern=@slow` 跳過它們（package.json:12）。
- 呼叫 `scripts/suite.js` 的 `main()` 的測試先設 `process.env.FANKEEL_SUITE_LOCK` 到暫存路徑並刪 `FANKEEL_SUITE_HELD`，再 require（tests/suite-baseline-run.test.js:14-16）。
- package.json 沒有 dependencies，不得新增。
- 本組只改 `scripts/suite.js`、`tests/suite-baseline.test.js`、`tests/suite-not-run-base.test.js`、`docs/90-agent/records/2026-11-28-land-test-gaps.md`；`lib/suite.js`、`scripts/land.js`、`scripts/residue.js`、`docs/README.md` 只讀。鄰居 session 在改 `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`，不得碰。
- 文件用繁體中文；report 頁 frontmatter 為 `status: current` 與 `last_verified: <日期>`（docs/90-agent/reports/2026-11-26-trovara-trial.md:1-4）。
- 版本號只由 `scripts/version.js` 動，本組不動（land 做）。

## Risks

- fankeel 的 `.gitignore` 只有 `node_modules/`（帶斜線只比對目錄），git 把 junction 當符號連結看，乾淨副本裡的連結會顯示成未追蹤 — Task 1 — 先確認 `uncommittedClaims` 與 `revertMine` 只看認領路徑與衝突行，不看未追蹤的 `node_modules`（scripts/suite.js:375-422 讀過，不受影響）；測試 repo 的 .gitignore 兩種寫法都放。
- vitest 從連結進來的 `station-ui/node_modules` 解析到真實路徑（主 checkout 底下），可能被 vite 的 `server.fs.allow` 擋 — Task 1 — 這只能在真 repo 量；Task 1 第 6 步跑一次真 repo 的 `--baseline HEAD` 看 `station-ui component tests pass under vitest @slow` 是否出現在 TAP 且不是 SKIP，沒跑到就寫進回報，不在本組改。
- `git worktree remove --force` 或 `fs.rmSync(recursive)` 若穿過 junction 會清空真的 node_modules — Task 1 — 先拆連結再移除；拆不掉就整個保留 worktree 並在 stderr 說路徑，Task 1 的測試斷言移除後原套件檔還在。
- `runFiles` 只保留紅檔的 stdout（lib/suite.js:373），跳過的那檔單獨跑是綠，跳過名會丟 — Task 2 — 用 `runFiles` 的第 6 個參數 `run` 包一層，在每次 `runSuite` 回來時就讀 SKIP。
- 盤點表裡 task-20261119T094337 與 task-20261124T070856 第二次紅（80 個）沒有 land.md 寫明原因 — Task 3 — 依 main-suite.tap 的測試名歸類並在證據欄寫「依測試名推斷」，不寫成已證實。

## Task 1: 乾淨副本接上 node_modules 連結

**Files:**
- Modify: `scripts/suite.js` — 新增 `linkModules`、`unlinkModules`；`inCleanTree` 建好 worktree 後接連結、結束先拆連結；export 兩者；檔頭說明加兩行
- Read: `lib/suite.js` — `runSuite`、`retryOnce`、`recordBaseline`、`againstBase` 的形狀，不改
- Read: `tests/suite-baseline-run.test.js` — 鎖檔環境變數與 repo() 寫法照抄
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/suite-baseline.test.js`

**Interfaces:**
- Consumes: none
- Produces: `linkModules(tree: string, dir: string) → string[]`（做出的連結的絕對路徑）；`unlinkModules(links: string[]) → string[]`（拆不掉的路徑）；`inCleanTree(tree, sha, prep, fn)` 簽名不變，回傳 `{ value } | { fail }` 不變

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫失敗的測試。在 `tests/suite-baseline.test.js` 檔頭 `const tmp = require('./tmp.js');` 之後加鎖檔設定，並在檔尾加兩個測試：

In `tests/suite-baseline.test.js`, after `const tmp = require('./tmp.js');`, add:

```js
const registry = require('../lib/registry.js');

// suite-11: main() takes the machine lock; a scratch one keeps this file off the real one.
process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
```

In `tests/suite-baseline.test.js`, at the end of the file, add:

```js
// suite-11: a test that skips without ui/node_modules — as tests/station-v2-ui.test.js:13
// skips without station-ui/node_modules — and is red where it runs.
const UI_ID = 'abcdef0111';
const UI_DATA = { task: 't', stage: 'build', active: true, started: '2026-11-07T03:26:23.000Z' };
const UI_TEST = "const fs = require('node:fs');\nconst path = require('node:path');\n"
    + "require('node:test')('ui', { skip: !fs.existsSync(path.join(__dirname, 'ui', 'node_modules', 'marker', 'index.js')) && 'ui/node_modules is not installed' }, () => { throw new Error('red at main too'); });\n";
const MARKER = (dir) => path.join(dir, 'ui', 'node_modules', 'marker', 'index.js');

function uiRepo() {
    const dir = tmp('fankeel-suite-ui-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\nnode_modules\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-concurrency=1' } }));
    fs.mkdirSync(path.join(dir, 'ui'));
    fs.writeFileSync(path.join(dir, 'ui', 'package.json'), JSON.stringify({ name: 'ui' }));
    fs.writeFileSync(path.join(dir, 'ui.test.js'), UI_TEST);
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const base = git(dir, ['rev-parse', 'HEAD']);
    fs.mkdirSync(path.dirname(MARKER(dir)), { recursive: true });
    fs.writeFileSync(MARKER(dir), 'module.exports = 1;\n');
    fs.writeFileSync(path.join(dir, 'c.js'), 'module.exports = 1;\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'head']);
    registry.writeSession(dir, UI_ID, UI_DATA);
    return { dir, base, head: git(dir, ['rev-parse', 'HEAD']) };
}

test('suite-11: linkModules links only beside a package.json the checkout holds, and unlinkModules leaves the packages whole', () => {
    const { linkModules, unlinkModules } = require('../scripts/suite.js');
    const tree = tmp('fankeel-links-tree-');
    const dir = tmp('fankeel-links-dir-');
    for (const sub of ['', 'ui', 'other']) {
        fs.mkdirSync(path.join(tree, sub, 'node_modules', 'm'), { recursive: true });
        fs.writeFileSync(path.join(tree, sub, 'node_modules', 'm', 'index.js'), '1');
    }
    fs.writeFileSync(path.join(dir, 'package.json'), '{}');
    fs.mkdirSync(path.join(dir, 'ui'));
    fs.writeFileSync(path.join(dir, 'ui', 'package.json'), '{}');
    fs.mkdirSync(path.join(dir, 'other'));
    const links = linkModules(tree, dir);
    assert.deepEqual(links.map((l) => path.relative(dir, l)).sort(), ['node_modules', path.join('ui', 'node_modules')].sort());
    assert.ok(fs.existsSync(path.join(dir, 'ui', 'node_modules', 'm', 'index.js')));
    assert.equal(fs.existsSync(path.join(dir, 'other', 'node_modules')), false);
    assert.deepEqual(unlinkModules(links), []);
    assert.equal(fs.existsSync(path.join(dir, 'ui', 'node_modules')), false);
    assert.ok(fs.existsSync(path.join(tree, 'ui', 'node_modules', 'm', 'index.js')));
    assert.ok(fs.existsSync(path.join(tree, 'node_modules', 'm', 'index.js')));
});

test('suite-11: with ui/node_modules installed here, the base runs the ui test red, --check stands on it, and the packages survive both clean checkouts @slow', () => {
    const { main } = require('../scripts/suite.js');
    const { dir, base, head } = uiRepo();
    const b = main(['--session', UI_ID, '--root', dir, '--baseline', base]);
    assert.equal(b.ok, true, b.text);
    assert.match(b.text, / — red at base: ui — in /);
    assert.ok(fs.existsSync(MARKER(dir)), 'the base checkout removed the packages its link pointed at');
    const r = main(['--session', UI_ID, '--root', dir]);
    assert.equal(r.ok, false, r.text);
    assert.match(r.text, /1 fail @ /);
    assert.ok(fs.existsSync(MARKER(dir)), 'the clean run removed the packages its link pointed at');
    const trees = git(dir, ['worktree', 'list', '--porcelain']).split('\n').filter((l) => l.startsWith('worktree '));
    assert.equal(trees.length, 1, trees.join('\n'));
    const check = main(['--session', UI_ID, '--root', dir, '--check']);
    assert.equal(check.ok, true, check.text);
    assert.equal(check.text, 'suite: record stands @ ' + head.slice(0, 8) + ' — red as at base ' + base.slice(0, 8) + ': ui');
});
```

2. 跑它，看它失敗：

```sh
node --test tests/suite-baseline.test.js
```

預期：`linkModules is not a function`，以及 `@slow` 那條的 `--baseline` 行沒有 `red at base: ui`（對照組裡 ui 測試被跳過）。

3. 寫實作。在 `scripts/suite.js`，`const BASE_NAMES = 10;` 之後、`inCleanTree` 之前加：

In `scripts/suite.js`, above `// Run fn(dir) in a detached worktree of tree's repository at sha, removed after.`, add:

```js
// suite-11: the node_modules directories tree has and a clean checkout lacks — at the
// top and one directory down, beside a package.json the checkout holds — linked into
// dir (a junction on Windows, which needs no rights), so a test that skips without its
// packages, as tests/station-v2-ui.test.js does, runs there as it runs here.
// Returns the links made, for unlinkModules; one that cannot be made is said on stderr.
function linkModules(tree, dir) {
    const made = [];
    const subs = [''];
    try {
        for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
            if (d.isDirectory() && d.name !== '.git' && d.name !== 'node_modules') subs.push(d.name);
        }
    } catch (e) {
        return made;
    }
    for (const sub of subs) {
        if (!fs.existsSync(path.join(dir, sub, 'package.json'))) continue;
        const from = path.join(tree, sub, 'node_modules');
        const to = path.join(dir, sub, 'node_modules');
        let isDir = false;
        try { isDir = fs.statSync(from).isDirectory(); } catch (e) { /* not installed here */ }
        if (!isDir || fs.existsSync(to)) continue;
        try {
            fs.symlinkSync(from, to, 'junction');
            made.push(to);
        } catch (e) {
            process.stderr.write('suite: could not link ' + from + ' into the clean checkout (' + e.code + ') — tests that need it are skipped there\n');
        }
    }
    return made;
}

// The links linkModules made, removed as links — never through them — before the
// checkout is. Returns the ones that would not come off.
function unlinkModules(links) {
    const stuck = [];
    for (const l of links) {
        try {
            fs.unlinkSync(l);
        } catch (e) {
            try { fs.rmdirSync(l); } catch (e2) { stuck.push(l); }
        }
    }
    return stuck;
}

```

4. 在 `scripts/suite.js` 的 `inCleanTree`，把 `try { const why = prep ...` 到函式結尾的那段換成先接連結、結束先拆：

In `scripts/suite.js`, in `inCleanTree`, replace the block from the second `try {` (the one calling `prep`) to the function's closing brace with:

```js
    let links = [];
    try {
        links = linkModules(tree, base);
        const why = prep ? prep(base) : null;
        return why ? { fail: why } : { value: fn(base) };
    } finally {
        const stuck = unlinkModules(links);
        if (stuck.length) {
            process.stderr.write('suite: left the base worktree ' + base + ' in place — ' + stuck.join(', ') + ' would not come off, and removing the tree through a link would empty what it points at; remove the link by hand, then git worktree remove --force ' + base + '\n');
        } else {
            try {
                execFileSync('git', ['worktree', 'remove', '--force', base], { cwd: tree, stdio: 'ignore', windowsHide: true });
            } catch (e) {
                process.stderr.write('suite: could not remove the base worktree ' + base + ' — run git worktree remove --force ' + base + ', then git worktree prune\n');
            }
            try { fs.rmSync(parent, { recursive: true, force: true }); } catch (e) { /* the line above names it */ }
        }
    }
}
```

5. 在 `scripts/suite.js` 檔頭 `// it under \`baseline\` in suite.json (land-14); ...` 那段之後加說明，並把 export 補上：

In `scripts/suite.js`, after the header line `// whose every red test was red there too, saying \` — red as at base <sha8>: <names>\`.`, add:

```js
// suite-11: every clean checkout — --baseline's and the whole run's — gets this tree's
// node_modules linked in (linkModules), top level and beside each package.json one level
// down, and the links come off before the checkout is removed.
```

In `scripts/suite.js`, replace the `module.exports` line with:

```js
module.exports = { main, waitLine, browserProblem, stallOf, stallLine, busiestNow, uncommittedClaims, linkModules, unlinkModules };
```

6. 跑它，看它通過，再在真 repo 量一次 vitest（Risks 第 2 條）：

```sh
node --test tests/suite-baseline.test.js
node --test tests/suite-baseline-run.test.js tests/suite-clean.test.js
```

真 repo 量法：在本任務的 session 下跑 `node scripts/suite.js --session <id> --baseline HEAD --command "node --test tests/station-v2-ui.test.js"`，看那行是 `1 pass` 或 `red at base`，而不是 `0 pass, 0 fail`（跳過）；結果寫進回報。

7. Commit：`fix(suite): clean checkouts link this tree's node_modules (suite-11)`。

## Task 2: 對照組跳過的紅列成 not run at base

**Files:**
- Modify: `scripts/suite.js` — 新增 `skippedNames`、`skipsPath`、`notRunAtBase`；`baselineRun` 收集跳過名、寫 `suite-base-skipped.json`、行尾加 ` — not run at base: <names>`；`--check` 被拒時接上 `notRunAtBase`；export `skippedNames`
- Read: `lib/suite.js` — `runSuite`、`runFiles` 的第 6 個參數 `run`、`retryOnce`、`recordPath`、`readRecord`、`againstBase`、`blocker`，不改
- Read: `lib/json.js` — `readObject(file) → object | null`
- Read: `tests/suite-baseline-run.test.js` — 寫法照抄
- Test: `tests/suite-not-run-base.test.js`

**Interfaces:**
- Consumes: `linkModules(tree: string, dir: string) → string[]`（Task 1；本 task 的測試刻意讓跳過條件不靠 node_modules，連結接不住它）
- Produces: `skippedNames(text: string) → string[]`（TAP 裡 `ok N - <name> # SKIP` 的名字，去重、照出現順序）；檔案 `<suite.json 所在目錄>/suite-base-skipped.json` = `{ "sha": "<base 全 sha>", "skipped": ["<name>", …] }`；`--baseline` 行多一段 ` — not run at base: <names>`；被拒的 `--check` 行多一段 ` — not run at base <sha8> (skipped there, so not this branch's): <names> — …`

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫失敗的測試。

In `tests/suite-not-run-base.test.js`, write:

```js
'use strict';
// suite-11: a test red here that the base checkout skipped — its packages were not
// there — is named "not run at base" by --baseline and by a refused --check, rather
// than read as a test this branch turned red.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const suite = require('../lib/suite.js');
const tmp = require('./tmp.js');

// main() takes the machine lock; a scratch one keeps this file off the real one.
process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main, skippedNames } = require('../scripts/suite.js');

const ID = 'abcdef0112';
const DATA = { task: 't', stage: 'build', active: true, started: '2026-11-07T03:26:23.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
// Skips without vendor/marker.js — ignored, untracked, and not a node_modules, so no link carries it.
const VENDOR_TEST = "const fs = require('node:fs');\nconst path = require('node:path');\n"
    + "require('node:test')('ui', { skip: !fs.existsSync(path.join(__dirname, 'vendor', 'marker.js')) && 'vendor is not installed' }, () => { throw new Error('red at main too'); });\n";

function repo() {
    const dir = tmp('fankeel-suite-not-run-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'vendor/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-concurrency=1' } }));
    fs.writeFileSync(path.join(dir, 'ui.test.js'), VENDOR_TEST);
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const base = git(dir, ['rev-parse', 'HEAD']);
    fs.mkdirSync(path.join(dir, 'vendor'));
    fs.writeFileSync(path.join(dir, 'vendor', 'marker.js'), 'module.exports = 1;\n');
    fs.writeFileSync(path.join(dir, 'c.js'), 'module.exports = 1;\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'head']);
    registry.writeSession(dir, ID, DATA);
    return { dir, base };
}

test('skippedNames reads the SKIP leaves of a TAP run, once each, in order', () => {
    const tap = 'ok 1 - a # SKIP no packages\nnot ok 2 - b\nok 3 - c\n    ok 1 - d # skip x\nok 4 - a # SKIP again\n';
    assert.deepEqual(skippedNames(tap), ['a', 'd']);
    assert.deepEqual(skippedNames(''), []);
    assert.deepEqual(skippedNames(undefined), []);
});

test('a test red in the shared folder and skipped at the base is named not run at base by --baseline and by a refused --check @slow', () => {
    const { dir, base } = repo();
    const r = main(['--session', ID, '--root', dir, '--tree', dir]);
    assert.equal(r.ok, false, r.text);
    const b = main(['--session', ID, '--root', dir, '--baseline', base]);
    assert.equal(b.ok, true, b.text);
    assert.match(b.text, / — not run at base: ui — in /);
    const kept = JSON.parse(fs.readFileSync(path.join(path.dirname(suite.recordPath(dir, DATA)), 'suite-base-skipped.json'), 'utf8'));
    assert.deepEqual(kept, { sha: base, skipped: ['ui'] });
    const check = main(['--session', ID, '--root', dir, '--check']);
    assert.equal(check.ok, false, check.text);
    assert.match(check.text, new RegExp(' — not run at base ' + base.slice(0, 8) + " \\(skipped there, so not this branch's\\): ui — "));
});

test('with no red run here yet, the base still keeps what it skipped but names nothing not run @slow', () => {
    const { dir, base } = repo();
    const b = main(['--session', ID, '--root', dir, '--baseline', base]);
    assert.equal(b.ok, true, b.text);
    assert.doesNotMatch(b.text, /not run at base/);
    const kept = JSON.parse(fs.readFileSync(path.join(path.dirname(suite.recordPath(dir, DATA)), 'suite-base-skipped.json'), 'utf8'));
    assert.deepEqual(kept, { sha: base, skipped: ['ui'] });
});
```

2. 跑它，看它失敗：

```sh
node --test tests/suite-not-run-base.test.js
```

預期：`skippedNames is not a function`；`@slow` 那條沒有 `not run at base`。

3. 寫實作。在 `scripts/suite.js`，`const BASE_NAMES = 10;` 之後加：

In `scripts/suite.js`, after `const BASE_NAMES = 10;`, add:

```js
// suite-11: the names a node --test TAP run skipped — its `ok N - <name> # SKIP` points —
// once each, in the order they came.
function skippedNames(text) {
    const out = [];
    for (const line of String(text || '').split(/\r?\n/)) {
        const m = /^\s*ok \d+ - (.+?)\s+#\s*SKIP\b/i.exec(line);
        if (m && !out.includes(m[1])) out.push(m[1]);
    }
    return out;
}

// suite-11: beside suite.json, what the last --baseline run skipped: { sha, skipped }.
const skipsPath = (file) => path.join(path.dirname(file), 'suite-base-skipped.json');

// suite-11: on a refused --check, the red names not red at the base that the base run
// skipped rather than passed — ` — not run at base <sha8> (skipped there, so not this
// branch's): <names> — …` — or ''. lib/suite.js blocker still refuses them: land's
// check is its, and this line only says what the base could not see.
function notRunAtBase(root, data, projectRoot) {
    const rec = suite.readRecord(root, data);
    const file = suite.recordPath(root, data);
    if (!rec || rec.unreadable || !file) return '';
    const cmp = suite.againstBase(rec, projectRoot);
    const kept = readObject(skipsPath(file));
    if (!cmp || !kept || kept.sha !== cmp.base || !Array.isArray(kept.skipped)) return '';
    const names = cmp.fresh.filter((n) => kept.skipped.includes(n));
    if (!names.length) return '';
    return ' — not run at base ' + cmp.base.slice(0, 8) + " (skipped there, so not this branch's): " + names.join('; ')
        + ' — the base checkout lacked what they skip without; install it in ' + projectRoot + ' so suite.js links it in, then run --baseline again';
}
```

4. 在 `scripts/suite.js` 的 `baselineRun`，把 `const ran = inCleanTree(...)` 那一句換成收集跳過名的版本：

In `scripts/suite.js`, in `baselineRun`, replace the `const ran = inCleanTree(tree, sha, mine ? ...` statement with:

```js
    // suite-11: every runSuite of the base reports what it skipped; runFiles keeps only red stdout.
    const skipped = [];
    const watch = (t, c, e, o) => {
        const r = suite.runSuite(t, c, e, o);
        skipped.push(...skippedNames(r.stdout));
        return r;
    };
    const ran = inCleanTree(tree, sha, mine ? (dir) => revertMine(dir, values.session, data.started) : null, (base) => withLock({ session: values.session, tree: base, command }, (env, held) => {
        const opts = { lock: held };
        return only ? suite.runFiles(base, command, only, env, opts, watch) : suite.retryOnce(base, watch(base, command, env, opts), env, opts);
    }));
```

5. 同一函式裡，把 `const scope = ...` 與 `return { text: 'suite: baseline ' ...` 兩行換成：

In `scripts/suite.js`, in `baselineRun`, replace the `const scope = only ? ...` line and the `return { text: 'suite: baseline ' + ...` line with:

```js
    const scope = only ? ' — only ' + only.join(', ') : '';
    const skips = [...new Set(skipped)];
    fs.writeFileSync(skipsPath(file), JSON.stringify({ sha: result.sha, skipped: skips }, null, 2) + '\n');
    const here = rec && !rec.unreadable && rec.command === command && Array.isArray(rec.failed) ? rec.failed : [];
    const notRun = here.filter((n) => skips.includes(n));
    const unrun = notRun.length ? ' — not run at base: ' + notRun.join('; ') : '';
    return { text: 'suite: baseline ' + lineOf(result).slice('suite: '.length) + scope + red + unrun + ' — in ' + file, ok: true };
```

6. 在 `main()` 的 `--check` 分支，把 `if (why) return { text: 'suite: ' + why, ok: false };` 換成：

In `scripts/suite.js`, in `main()`, inside `if (values.check) {`, replace `if (why) return { text: 'suite: ' + why, ok: false };` with:

```js
        if (why) return { text: 'suite: ' + why + notRunAtBase(root, data, projectRoot), ok: false };
```

7. 檔頭與 export：

In `scripts/suite.js`, after the suite-11 header lines Task 1 added, add:

```js
// --baseline also keeps what the base run skipped in suite-base-skipped.json beside
// suite.json, and names a red test of the last run here that the base skipped as
// ` — not run at base: <names>`; a refused --check names them the same way.
```

In `scripts/suite.js`, replace the `module.exports` line with:

```js
module.exports = { main, waitLine, browserProblem, stallOf, stallLine, busiestNow, uncommittedClaims, linkModules, unlinkModules, skippedNames };
```

8. 跑它，看它通過：

```sh
node --test tests/suite-not-run-base.test.js tests/suite-baseline.test.js tests/suite-baseline-run.test.js
```

9. Commit：`feat(suite): a red the base skipped is named not run at base (suite-11)`。

## Task 3: land 測試紅的盤點表

**Files:**
- Modify: `docs/90-agent/records/2026-11-28-land-test-gaps.md` — 新頁：過去每次 land test 步紅的盤點、原因類別、suite-12 目標 1 到 4 各接得住哪一類、哪些還沒落地
- Read: `.fankeel/build/task-20261116T194526/land.md` — 第 9、13 行
- Read: `.fankeel/build/task-20261119T094337/main-suite.tap` — 14 個 `not ok` 的測試名
- Read: `.fankeel/build/task-20261124T070856/land.md` — 第 16、26 行
- Read: `.fankeel/build/task-20261126T160536/land.md` — 第 20 行
- Read: `.fankeel/build/task-20261126T170645/land.md` — 第 11、13 行
- Read: `docs/90-agent/todo/suite-12.md` — 第 8 行的四次被擋
- Read: `.fankeel/build/*/land-log.jsonl` — step 1 逐個讀
- Read: `.fankeel/build/*/suite.tap` — 頁面引用
- Read: `scripts/land.js` — :353
- 頁面引用 scripts/suite.js :144-224（Task 2 改過之後的行號，step 1 開檔時再對）

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the page; the implementer re-runs the count below and corrects a row whose numbers differ.

1. 重跑盤點，確認仍是 11 份 land-log、10 次紅（2026-11-28 讀到的數）：

```sh
node -e "const fs=require('fs'),p=require('path');const b='.fankeel/build';let n=0;for(const d of fs.readdirSync(b)){const f=p.join(b,d,'land-log.jsonl');if(!fs.existsSync(f))continue;n++;for(const l of fs.readFileSync(f,'utf8').split(/\r?\n/)){if(!l)continue;let j;try{j=JSON.parse(l)}catch(e){continue}if(j.step==='test'&&j.data&&j.data.ok===false)console.log(d,j.at.slice(0,16),String(j.data.sha).slice(0,8),j.data.tree,j.data.pass,j.data.fail)}}console.log('logs',n)"
```

數字不同時，照輸出改下表的列，新出現的任務讀它的 land.md 歸類。

2. 寫頁面。

In `docs/90-agent/records/2026-11-28-land-test-gaps.md`, write:

```md
---
status: current
last_verified: 2026-11-28
---

# land 測試落差盤點（suite-12）

一句話：11 份 land-log 裡有 10 次 test 步是紅的，分在 5 個任務；全部在共用的 main 資料夾 F:\ymlab\fankeel 跑。最常見的兩類是「main 本來就紅」（5 個任務都有）和「共用資料夾裡沒進 git 的檔」（4 個任務）；「verify 沒跑到的 @slow」與「對照組跳過算通過」各一次。

資料來源：`.fankeel/build/<task>/land-log.jsonl` 的 `"step":"test"` 且 `ok:false` 的行（scripts/land.js:353 寫入），原因取自同目錄的 land.md 與 suite.tap；沒有 land.md 寫明的，依失敗測試名推斷，證據欄註明。

## 原因類別

| 代號 | 類別 | 說明 |
|---|---|---|
| A | verify 沒跑到 | verify 跑 `--fast`，`@slow` 的測試到 land 才第一次跑 |
| B | main 本來就紅 | 別的 session 留在 main 的紅，不是這條分支造成 |
| C | 共用資料夾沒進 git 的檔 | land 的 test 步在 main 資料夾跑 `tests/*.test.js`，別人沒提交的測試檔與頁面一起被跑或被數到 |
| D | 對照組跳過算通過 | `--baseline` 的乾淨副本沒有 node_modules，vitest 測試在那裡被跳過，於是 main 上也紅的它被當成新紅（suite-11） |
| E | 機器負載 | 預設並行下計時或連接埠測試紅，單獨跑或降並行就綠 |

## 每次 land 的紅

| # | 任務 | test 步（時間、sha） | pass / fail | 類別 | 證據 |
|---|---|---|---|---|---|
| 1 | task-20261116T194526 | 11-16 21:39 @ 1fc2c58a | 9182 / 22 | B | land.md:9「全套在 main 上仍有其他 session 的 11 個紅」；land.md:13「`land.js release` 沒有基準比對」 |
| 2 | task-20261119T094337 | 11-19 15:59 @ 7696dc5b | 7659 / 14 | C、E、B | 依 main-suite.tap 測試名推斷：`the index says as many pages as docs/ has`、`every fact of the four TikTok rows is on seen.md, and tiktok-sources.md is gone` 是 C；`a held port rejects well inside 60s`、兩條 render `@slow` 是 E；其餘 9 條是 B |
| 3 | task-20261124T070856 | 11-24 11:26 @ f1c3608b | 7890 / 6 | C、E | land.md:26 未追蹤的 tiktok-sources.md 讓 2 個測試紅；land.md:16 預設並行下 3 個計時測試紅 |
| 4 | task-20261124T070856 | 11-24 11:48 @ f1c3608b | 7816 / 80 | E | 同一 sha 再跑，紅數跳到 80 後又回到 4，沒有程式改動；依此推斷為機器負載，land.md 沒寫這一次 |
| 5 | task-20261124T070856 | 11-24 12:00 @ f1c3608b | 7892 / 4 | E | land.md:16，最後以 `--concurrency 8` 跑綠 |
| 6 | task-20261126T170645 | 11-26 19:09 @ c28babf0 | 8400 / 220 | C、B | land.md:13「land.js release 在共用資料夾跑出 220 紅（其他 session 的 206 個未追蹤測試檔）」、「main 合併前就有 8 條紅」 |
| 7 | task-20261126T160536 | 11-27 00:03 @ 81bbf993 | 8465 / 222 | C、B、A | suite-12.md:8：main 資料夾 216 個沒進 git 的舊檔；source 與 sources-doc 在 main 本來就紅；Shell.test.tsx 是 @slow，verify 跑 --fast 沒跑到 |
| 8 | task-20261126T160536 | 11-27 00:15 @ 601379b8 | 8468 / 219 | C、B | 同上，修好一部分後再跑 |
| 9 | task-20261126T160536 | 11-27 00:26 @ 601379b8 | 8472 / 215 | C、B | 同上；land.md:20 之後把 216 個舊檔搬到 F:/ymlab/fankeel-leftovers-2026-11-27 |
| 10 | task-20261126T160536 | 11-27 00:37 @ 601379b8 | — / — | D | suite-12.md:8：對照組沒裝套件，跳過算通過，`--check` 拒絕 land（suite-11） |

## suite-12 的目標 1 到 4 接得住哪一類

| 目標 | 接住的類別 | 證明 | 落地了沒 |
|---|---|---|---|
| 1. release 在乾淨 checkout 跑或只跑 git ls-files 的測試；residue.js 把沒進 git 的測試檔列為缺陷 | C | — | 沒有：要改 scripts/land.js 的 release 與 scripts/residue.js，不在本組（task-20261127T172551 H 組）的檔案內 |
| 2. verify 跑這次改動碰到的 @slow 測試 | A | tests/suite-baseline.test.js 的 suite-11 兩條：乾淨副本與對照組現在接上 node_modules，land 的完整跑與對照組都跑得到 vitest | 一半：land 這端已補；verify 依改動挑 @slow 要改 verify 的 skill 或 agent，不在本組 |
| 3. verify 看到不是這條分支造成的紅時開 TODO 指名 commit，station 顯示 main 的紅數 | B | — | 沒有：要改 verify 與 station，不在本組 |
| 4. audit 定期跑 test-audit.js 並抽樣突變 | 不對應任何一次被擋 | — | 沒有：這條是預防，盤點裡沒有一次 land 紅是它能接住的 |
| suite-11（對照組接上 node_modules，接不上時列 not run at base） | D | tests/suite-baseline.test.js、tests/suite-not-run-base.test.js | 有 |

E（機器負載）不在 1 到 4 任何一條裡：第 2、3、4、5 次紅都有它。flaky-8 的 machine stall 行（scripts/suite.js:144-224）只在 ETIMEDOUT 過半時出現，計時與連接埠測試的紅不是 ETIMEDOUT，所以沒被標出來。
```

3. 檢查頁面沒被文件測試擋下：

```sh
node --test tests/docs-audit-todo.test.js tests/contract.test.js
```

紅在「新頁沒有 docs/README.md 索引列」時，不要改 docs/README.md（不在本組），把那行測試輸出寫進回報；索引列由 plan 階段的 session 在 notes 裡接手。

4. Commit：`docs: land test-gap inventory (suite-12)`。

## Coverage

| promise | task |
|---|---|
| suite-11 完成條件：對照組沒裝套件時，一個 main 上也紅的 vitest 測試會被列成 red at base 或 not run at base | Task 1（接上 node_modules 後列成 red at base）、Task 2（接不上時列成 not run at base） |
| suite-11 完成條件：--check 不再把它判成這條分支造成 | Task 1（`--check` 以 `red as at base` 通過）；接不上時的那半 struck — `lib/suite.js` blocker 不在本組 owns，Task 2 只在被拒的行上標 not run at base，land 時開後續 TODO |
| suite-11 目標：對照組裡跳過的測試標成「base 未跑」而不是通過，或對照組先接上 node_modules 目錄連結 | Task 1、Task 2 |
| suite-12 完成條件：盤點表列出過去每次 land 失敗與原因類別 | Task 3 |
| suite-12 完成條件：1 到 4 各有測試或紀錄證明落地 | struck — 1、3、4 與 2 的 verify 半邊要改 scripts/land.js、scripts/residue.js、verify skill、station、audit，不在本組 owns；Task 3 的表逐條寫明落地了沒，交接見 notes |
| suite-12 完成條件：下一個 land 不再因 verify 沒跑到的測試或沒進 git 的檔案而被擋 | struck — 只有 Task 1 讓 land 的乾淨副本跑得到 vitest；「沒進 git 的檔」要改 land.js release，見 notes |
| suite-12 目標 5：先盤點過去 land 失敗的紀錄，分類原因，確認 1 到 4 涵蓋得到 | Task 3 |
| 新頁 records/2026-11-28-land-test-gaps.md 進 docs/README.md 索引 | struck — docs/README.md 不在任何組 owns，land 補索引列 |
