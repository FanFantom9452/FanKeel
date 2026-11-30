---
status: design-intent
last_verified: 2026-11-29
task: task-20261129T142248
---

# 沒走到 land 的任務清單 Implementation Plan

**Goal:** 新增 `scripts/stalled.js`，把 2026-11-10 以後 `.fankeel/build` 有目錄、沒有 `land.md` 的任務逐個對 session 紀錄與分支分成「補卡／有未併 commit／判不出」，寫成 `stalled.md`，並對「補卡」那幾個用 `record.js fileClosing` 補任務卡，不 clear 任何 session。
**Architecture:** 一支只讀 registry 與 git 的腳本：`unlanded` 列目錄、`bySlug` 用 `handoff.dirFor` 把 session 對回目錄、`kindOf` 用 `git cherry <into> <branch>` 數沒併的 commit，分支已不在時由 `mergedInto` 在 `<into>` 的 merge commit 找這個任務的 `Fankeel-Task`／`Fankeel-Session` trailer，分出「併完被 `land.js clean` 刪掉」與「從沒併過」；`--apply` 才呼叫 F1 的 `fileClosing` 寫卡。它從不寫 `.fankeel/sessions/`。
**Tech Stack:** Node ≥22.13 內建模組（`node:fs`、`node:path`、`node:util` parseArgs、`node:child_process`），git ≥2.28（測試用 `git init -b main`；本機 2.56.0），`node --test`。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- Node 下限 `"node": ">=22.13"`（package.json `engines`）；不加任何相依套件（package.json 沒有 `dependencies`；CONTRIBUTING.md:41「no new dependency」）。
- `lib/` 不 require `scripts/` 或 `hooks/`，只能反方向（CONTRIBUTING.md:20）；本組只寫 `scripts/stalled.js`，它可以 require `lib/*` 與 `./record.js`。
- 四格縮排、檔頭 `'use strict';`、CommonJS `require`，git 呼叫用 `execFileSync` 加 `windowsHide: true`，失敗回 null 不丟例外（照 scripts/residue.js:41-52 的 `git()`）。
- 測試用 `node:test` 與 `node:assert/strict`，暫存目錄只能從 `tests/tmp.js` 取（`tmp(prefix)`，結束時刪），不直接用 `os.tmpdir()`。
- 每個 export 的名字都要有測試 import 它；新檔要先 `git add` 才會被 tests/source.test.js 看見（CONTRIBUTING.md:24）。
- 實作者只跑自己的測試 `node --test tests/stalled.test.js`，不跑全套；全套 `suite.js --fast` 由上層在 commit 一組前跑。
- 設計 R8：「agent 不 clear 任何一個」——腳本不寫、不改、不刪 `.fankeel/sessions/*.json`，不叫 `task.js down`／`clear`，不刪分支或 worktree。
- 本任務 TODO 條目不在組內 `todo.js done`（索引開頭：一律留到 land 一起關）。
- Commit 訊息首行 `<type>: <內容>`（如 `feat: ...`），結尾加 trailer `Fankeel-Req: R8`（lib/thread.js:179 讀這個 trailer）。

## Risks

- 「沒有 worktree」算補卡：沒有 `data.worktree` 的任務是直接在 main 上做（`scripts/task.js:1689` 只在開 worktree 時寫 `{ path, branch }`），它的 commit 本來就在 main，所以算「已併只缺紀錄」；若有人在 main checkout 留了沒 commit 的改動，卡上照樣只寫停在哪站，不會說做完 — Task 1 — 先讀 F:/ymlab/fankeel/.fankeel/sessions/75b346b5-ee60-4607-b2d0-6813056b6048.json 確認 worktree 欄形狀是 `{ "path": ..., "branch": "fk/75b346b5" }`。
- 用 cherry-pick 加改寫併進 main 的分支，`git cherry` 仍會印 `+`，會被列成「有未併 commit」——這是偏向交給使用者的那一邊，不會誤補卡 — Task 1 — 不處理，照列。
- `fileClosing` 由 F1 改寫（每次 down 都寫卡、順便收 land.md），本組只呼叫它 — Task 2 — 寫之前讀 `scripts/record.js` 的 `fileClosing({ root, projectRoot, sessionId, data })`；簽名不是這樣就停下回報，不自己改 record.js。
- 卡頭 `狀態：` 由 F2 產生，Task 2 的斷言靠它 — Task 2 — 先 `grep -n "狀態：" lib/taskcard.js`；F2 還沒落地就別跑 Task 2。
- 真跑一次會為每個「補卡」任務各做一個 `docs: task-<stamp> task card` commit，進到本分支的 build 範圍 — Task 2 — 真跑放在本任務自己的 commit 之後，回報時列出這批 commit 數。
- `registry.readAll(root, { shelf: true })` 會讀設定目錄的 shelf — Task 1 — 測試在 require 前把 `CLAUDE_CONFIG_DIR` 指到 `tmp()` 目錄（照 tests/down-card.test.js:13-14）。

## Task 1: 列出沒走到 land 的任務並分類

**Covers:** R8
**Components:** none
**Files:**
- Modify: `scripts/stalled.js` — 新檔：`unlanded`、`bySlug`、`mergedInto`、`kindOf`、`scan`、`rowsText`、`summary`、`main`
- Read: `lib/registry.js` — `readAll(projectRoot, { shelf: true })`（:234）、`resolveRoot(value)`（:135）
- Read: `lib/handoff.js` — `dirFor(root, data)`（:85）把 session 對到 `task-<stamp>[-<ms>]`
- Read: `scripts/residue.js` — `git()` 的寫法（:41-52）
- Read: `scripts/land.js` — merge 寫 `-m 'merge: <task>' -m <trailers>`（:259-267），`clean` 併完用 `-d` 刪分支（:390）
- Read: `scripts/commit.js` — `taskTrailers(data, sessionId)`（:334）產生 `Fankeel-Task: task-<stamp>` 與 `Fankeel-Session: <id>`
- Read: `lib/taskcard.js` — `mergeOf`（:24）用同樣兩個 trailer 找 merge commit
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/stalled.test.js`

**Interfaces:**
- Consumes: `registry.readAll(root, { shelf: true }) → { entries: [{ sessionId, data }], unreadable }`、`registry.resolveRoot(value) → string`、`handoff.dirFor(root, data) → string | null`
- Produces: `scan(root, { since, into, skip }) → [{ slug: string, entry: { sessionId, data } | null, kind: string }]`（`since` 是 `YYYYMMDD`，預設 `'20261110'`；`into` 預設 `'main'`；`skip` 是 session id，它的目錄不列）、`rowsText(rows) → string`（每列 `- <slug>｜<kind>\n`），CLI `node scripts/stalled.js --out <file> [--root <dir>] [--project <dir>] [--since YYYY-MM-DD] [--into <branch>] [--session <id>] [--apply]`（`--project`／`--apply` 在本 task 只解析，Task 2 才接上 `apply`），stdout 結尾 `stalled: <n> — 補卡 <a>、有未併 commit <b>、判不出 <c>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/stalled.test.js`, write:

```js
'use strict';
// handoff-sweep R8 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2):
// scripts/stalled.js sorts the build directories with no land.md into 補卡,
// 有未併 commit <n> 個 <branch> and 判不出, and clears nothing.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-stalled-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const stalled = require('../scripts/stalled.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'stalled.js');
const DIRECT = 'aaaaaaaa-1111-4111-8111-111111111111';
const AHEAD = 'bbbbbbbb-2222-4222-8222-222222222222';
const GONE = 'cccccccc-3333-4333-8333-333333333333';
const MERGED = 'dddddddd-4444-4444-8444-444444444444';
const LANDED = 'eeeeeeee-5555-4555-8555-555555555555';
const DELETED = 'ffffffff-6666-4666-8666-666666666666';
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const slugOf = (started) => 'task-' + started.replace(/[-:]/g, '').slice(0, 15);

function session(dir, id, started, over) {
    const data = Object.assign({ task: 'stalled ' + id.slice(0, 8), claims: [], route: ['build', 'verify', 'land'], stage: 'build',
        active: true, started, updated: started }, over);
    fs.writeFileSync(path.join(dir, '.fankeel', 'sessions', id + '.json'), JSON.stringify(data, null, 2) + '\n');
    buildDir(dir, slugOf(started), []);
}

function buildDir(dir, slug, files) {
    const at = path.join(dir, '.fankeel', 'build', slug);
    fs.mkdirSync(at, { recursive: true });
    for (const f of files) fs.writeFileSync(path.join(at, f), '# ' + f + '\n');
}

function repo() {
    const dir = tmp('fankeel-stalled-');
    git(dir, 'init', '-q', '-b', 'main');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), '.fankeel/\n');
    git(dir, 'add', 'README.md', '.gitignore');
    git(dir, 'commit', '-q', '-m', 'init');
    fs.mkdirSync(path.join(dir, '.fankeel', 'sessions'), { recursive: true });
    // fk/bbbbbbbb holds one commit main lacks; fk/dddddddd is main's own tip; fk/cccccccc never existed
    // and no merge names it; fk/ffffffff was merged into main the way land.js merge does, then deleted
    // the way land.js clean does.
    const wt = path.join(tmp('fankeel-stalled-wt-'), 'b');
    git(dir, 'worktree', 'add', '-q', '-b', 'fk/bbbbbbbb', wt);
    fs.writeFileSync(path.join(wt, 'work.txt'), 'not merged\n');
    git(wt, 'add', 'work.txt');
    git(wt, 'commit', '-q', '-m', 'work');
    git(dir, 'branch', 'fk/dddddddd');
    const wf = path.join(tmp('fankeel-stalled-wt-'), 'f');
    git(dir, 'worktree', 'add', '-q', '-b', 'fk/ffffffff', wf);
    fs.writeFileSync(path.join(wf, 'done.txt'), 'merged then deleted\n');
    git(wf, 'add', 'done.txt');
    git(wf, 'commit', '-q', '-m', 'done');
    git(dir, 'merge', '-q', '--no-ff', '-m', 'merge: stalled ffffffff',
        '-m', 'Fankeel-Task: task-20261118T010000\nFankeel-Session: ' + DELETED, 'fk/ffffffff');
    git(dir, 'worktree', 'remove', wf);
    git(dir, 'branch', '-d', 'fk/ffffffff');
    session(dir, DIRECT, '2026-11-12T01:00:00.000Z', {});
    session(dir, AHEAD, '2026-11-13T01:00:00.000Z', { worktree: { path: '.fankeel/worktrees/bbbbbbbb', branch: 'fk/bbbbbbbb' } });
    session(dir, GONE, '2026-11-14T01:00:00.000Z', { worktree: { path: '.fankeel/worktrees/cccccccc', branch: 'fk/cccccccc' } });
    session(dir, MERGED, '2026-11-15T01:00:00.000Z', { worktree: { path: '.fankeel/worktrees/dddddddd', branch: 'fk/dddddddd' } });
    session(dir, LANDED, '2026-11-16T01:00:00.000Z', { stage: 'land' });
    session(dir, DELETED, '2026-11-18T01:00:00.000Z', { worktree: { path: '.fankeel/worktrees/ffffffff', branch: 'fk/ffffffff' } });
    buildDir(dir, 'task-20261116T010000', ['land.md']);
    buildDir(dir, 'task-20261117T010000', ['survey.md']);
    buildDir(dir, 'task-20261101T010000', []);
    return dir;
}

const EXPECTED = [
    '- task-20261112T010000｜補卡',
    '- task-20261113T010000｜有未併 commit 1 個 fk/bbbbbbbb',
    '- task-20261114T010000｜判不出',
    '- task-20261115T010000｜補卡',
    '- task-20261117T010000｜判不出',
    '- task-20261118T010000｜補卡',
].join('\n') + '\n';

const run = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
const actives = (dir) => fs.readdirSync(path.join(dir, '.fankeel', 'sessions'))
    .map((n) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', n), 'utf8')).active);

test('scan: no land.md since 11-10 is a row; land.md or an earlier date is not', () => {
    const dir = repo();
    assert.equal(stalled.rowsText(stalled.scan(dir, { since: '20261110', into: 'main' })), EXPECTED);
});

test('a branch deleted after its merge is 補卡; a branch never merged and gone is 判不出', () => {
    const dir = repo();
    assert.equal(git(dir, 'branch', '--list', 'fk/ffffffff'), '');
    const kinds = Object.fromEntries(stalled.scan(dir, { since: '20261110', into: 'main' }).map((r) => [r.slug, r.kind]));
    assert.equal(kinds['task-20261118T010000'], '補卡');
    assert.equal(kinds['task-20261114T010000'], '判不出');
});

test('the CLI writes --out, prints the count line, and leaves every session active', () => {
    const dir = repo();
    const out = path.join(dir, '.fankeel', 'build', 'task-20261129T142248', 'stalled.md');
    const r = run(['--root', dir, '--out', out]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(fs.readFileSync(out, 'utf8'), EXPECTED);
    assert.match(r.stdout, /^stalled: 6 — 補卡 3、有未併 commit 1、判不出 2$/m);
    assert.deepEqual(actives(dir), [true, true, true, true, true, true]);
});

test('--session leaves that session own task out', () => {
    const dir = repo();
    const out = path.join(dir, 'stalled.md');
    const r = run(['--root', dir, '--out', out, '--session', DIRECT]);
    assert.equal(r.status, 0, r.stderr);
    assert.doesNotMatch(fs.readFileSync(out, 'utf8'), /task-20261112T010000/);
});

test('no --out is exit 2 with the usage line', () => {
    const r = run(['--root', repo()]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /^stalled\.js --out <file>/);
});
```

2. Run it and watch it fail:

```
node --test tests/stalled.test.js
```

Expected: every test fails with `Cannot find module '../scripts/stalled.js'`.

3. Write the minimal implementation. In `scripts/stalled.js`, write:

```js
#!/usr/bin/env node
'use strict';

// docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2 R8: the tasks that
// never reached land — a .fankeel/build/task-<stamp>/ dated --since or later
// with no land.md — each matched to its session record and its branch, one
// row per task in --out:
//   - task-<stamp>｜補卡                          no worktree, or every commit of its branch already in --into,
//                                                or its branch deleted after a merge into --into that names the task
//   - task-<stamp>｜有未併 commit <n> 個 <branch>  `git cherry <into> <branch>` has n `+` lines
//   - task-<stamp>｜判不出                         no session record, or its branch is gone and no merge names it
// Nothing is cleared, stood down or deleted here: the rows other than 補卡 go
// to the user at land.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const handoff = require('../lib/handoff.js');

const SLUG = /^task-(\d{8})T\d{6}(-\d{1,3})?$/;
const USAGE = 'stalled.js --out <file> [--root <dir>] [--project <dir>] [--since YYYY-MM-DD] [--into <branch>] [--session <id>] [--apply]';

// Best effort, as in scripts/residue.js: a git that fails gives null.
function git(cwd, args) {
    try {
        return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 15000 })
            .split(/\r?\n/).filter(Boolean);
    } catch (e) {
        return null;
    }
}

// Build directory names dated `since` (YYYYMMDD) or later with no land.md, minus `skip`.
function unlanded(root, since, skip) {
    const build = path.join(root, '.fankeel', 'build');
    let names = [];
    try {
        names = fs.readdirSync(build, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    } catch (e) {
        names = [];
    }
    return names.filter((n) => {
        const m = SLUG.exec(n);
        return Boolean(m) && m[1] >= since && n !== skip && !fs.existsSync(path.join(build, n, 'land.md'));
    }).sort();
}

// Each session record by the build directory it owns — handoff.dirFor, so a
// same-second `-<ms>` suffix matches too. The first record of a shared
// directory (an adopted task) keeps it.
function bySlug(root) {
    const out = new Map();
    for (const e of registry.readAll(root, { shelf: true }).entries) {
        const dir = handoff.dirFor(root, e.data);
        const slug = dir ? path.basename(dir) : null;
        if (slug && !out.has(slug)) out.set(slug, e);
    }
    return out;
}

// land.js clean deletes the task branch once it is merged (`git branch -d`), so
// a branch that is gone is told apart by the merge itself: land.js merge gives
// it the trailers of scripts/commit.js taskTrailers, `Fankeel-Task:
// task-<stamp>` and `Fankeel-Session: <id>`, the two lib/taskcard.js mergeOf
// looks a merge up by. Only merges count; ordinary commits carry them too.
function mergedInto(root, entry, into) {
    const stamp = String(entry.data.started || '').replace(/[-:]/g, '').slice(0, 15);
    const keys = (/^\d{8}T\d{6}$/.test(stamp) ? ['--grep=Fankeel-Task: task-' + stamp] : []).concat('--grep=Fankeel-Session: ' + entry.sessionId);
    const hit = git(root, ['log', '-1', '--merges', '--format=%H', '--fixed-strings', ...keys, into]);
    return Boolean(hit && hit.length);
}

function kindOf(root, entry, into) {
    if (!entry) return '判不出';
    const wt = entry.data.worktree;
    if (!wt) return '補卡';
    const branch = typeof wt.branch === 'string' ? wt.branch.trim() : '';
    if (!branch) return '判不出';
    if (!git(root, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + branch])) return mergedInto(root, entry, into) ? '補卡' : '判不出';
    const cherry = git(root, ['cherry', into, branch]);
    if (cherry === null) return '判不出';
    const ahead = cherry.filter((l) => l.startsWith('+')).length;
    return ahead ? '有未併 commit ' + ahead + ' 個 ' + branch : '補卡';
}

function scan(root, { since = '20261110', into = 'main', skip = null } = {}) {
    const sessions = bySlug(root);
    const mine = skip ? [...sessions.entries()].find(([, e]) => e.sessionId === skip) : null;
    return unlanded(root, since, mine ? mine[0] : null).map((slug) => {
        const entry = sessions.get(slug) || null;
        return { slug, entry, kind: kindOf(root, entry, into) };
    });
}

function rowsText(rows) {
    return rows.map((r) => '- ' + r.slug + '｜' + r.kind + '\n').join('');
}

function summary(rows) {
    const n = (re) => rows.filter((r) => re.test(r.kind)).length;
    return 'stalled: ' + rows.length + ' — 補卡 ' + n(/^補卡$/) + '、有未併 commit ' + n(/^有未併/) + '、判不出 ' + n(/^判不出$/);
}

const OPTIONS = { out: { type: 'string' }, root: { type: 'string' }, project: { type: 'string' }, since: { type: 'string' },
    into: { type: 'string' }, session: { type: 'string' }, apply: { type: 'boolean' } };

function main(argv) {
    let values;
    try {
        ({ values } = parseArgs({ args: argv, options: OPTIONS }));
    } catch (e) {
        return { code: 2, text: USAGE };
    }
    const since = (values.since || '2026-11-10').replace(/-/g, '');
    if (!values.out || !/^\d{8}$/.test(since)) return { code: 2, text: USAGE };
    const root = registry.resolveRoot(values.root);
    const rows = scan(root, { since, into: values.into || 'main', skip: values.session || null });
    const out = path.resolve(values.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, rowsText(rows));
    return { code: 0, text: rowsText(rows) + summary(rows) + '\nstalled: wrote ' + out };
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    (r.code ? process.stderr : process.stdout).write(r.text + '\n');
    process.exit(r.code);
}

module.exports = { scan, rowsText };
```

4. Run it and watch it pass:

```
node --test tests/stalled.test.js
```

Expected: `# pass 5`、`# fail 0`.

5. Commit:

```
git add scripts/stalled.js tests/stalled.test.js
git commit -m "feat: stalled.js lists the tasks that never reached land" -m "Fankeel-Req: R8"
```

## Task 2: `--apply` 補卡，並對本專案真跑一次

**Covers:** R8
**Components:** none
**Files:**
- Modify: `scripts/stalled.js` — 新增 `apply(root, rows, project)`、`main` 末行改成依 `values.apply`／`values.project` 呼叫它、`require('../lib/docs.js')`、`module.exports` 加 `apply`（`--apply`／`--project` 兩個選項 Task 1 的 `OPTIONS` 已宣告）
- Read: `scripts/record.js` — F1 的 `fileClosing({ root, projectRoot, sessionId, data })`（:767），只呼叫不改
- Read: `lib/docs.js` — `projectRootsFor(registryRoot, paths, onWarn)`（:314）、`warnOnce`（:284）
- Read: `lib/taskcard.js` — F2 寫的卡頭 `狀態：` 行，斷言依它
- Test: `tests/stalled.test.js`

**Interfaces:**
- Consumes: `scan(root, { since, into, skip })`、`rowsText(rows)`（Task 1）；共用介面 `record.js` 寫卡時機（F1）：`fileClosing({ root, projectRoot, sessionId, data }) → string[]`，每列如 `record: <records>/<slug>/card.md committed|unchanged`；共用介面 card.md 卡頭（F2）：標題下第一行 `狀態：已收尾` | `狀態：停在 <stage>` | `狀態：收尾沒記錄`
- Produces: `apply(root, rows, project) → string[]`（每列 `<slug> <fileClosing 的一列>`，只對 `kind === '補卡'` 且有 session 的列）；共用介面的 stalled.md（.fankeel/build/task-20261129T142248/stalled.md，ignored，不進 git），每列 `- task-<stamp>｜<補卡|有未併 commit <n> 個 <branch>|判不出>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests and one recorded run.

1. Write the failing test. In `tests/stalled.test.js`, append:

```js
test('--apply files the card of each 補卡 row and of no other, and clears nothing', () => {
    const dir = repo();
    const r = run(['--root', dir, '--out', path.join(dir, 'stalled.md'), '--apply']);
    assert.equal(r.status, 0, r.stderr);
    for (const slug of ['task-20261112T010000', 'task-20261115T010000', 'task-20261118T010000']) {
        const filed = path.join(dir, 'docs', 'records', slug, 'card.md');
        assert.ok(fs.existsSync(filed), slug + ' has its card');
        assert.match(fs.readFileSync(filed, 'utf8'), /^狀態：/m);
        assert.match(r.stdout, new RegExp('^' + slug + ' record: docs/records/' + slug + '/card\\.md committed$', 'm'));
    }
    for (const slug of ['task-20261113T010000', 'task-20261114T010000', 'task-20261117T010000']) {
        assert.ok(!fs.existsSync(path.join(dir, 'docs', 'records', slug)), slug + ' gets no card');
    }
    assert.match(git(dir, 'log', '--format=%s'), /^docs: task-20261112T010000 task card$/m);
    assert.deepEqual(actives(dir), [true, true, true, true, true, true]);
});

test('--project files the cards in that repository instead', () => {
    const dir = repo();
    const other = tmp('fankeel-stalled-project-');
    git(other, 'init', '-q', '-b', 'main');
    git(other, 'config', 'user.email', 't@example.com');
    git(other, 'config', 'user.name', 't');
    git(other, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(other, 'README.md'), '# o\n');
    git(other, 'add', 'README.md');
    git(other, 'commit', '-q', '-m', 'init');
    const r = run(['--root', dir, '--out', path.join(dir, 'stalled.md'), '--apply', '--project', other]);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(fs.existsSync(path.join(other, 'docs', 'records', 'task-20261112T010000', 'card.md')));
    assert.ok(!fs.existsSync(path.join(dir, 'docs', 'records', 'task-20261112T010000')));
});

test('apply skips every row that is not 補卡', () => {
    const dir = repo();
    const rows = stalled.scan(dir, { since: '20261110', into: 'main' }).filter((x) => x.kind !== '補卡');
    assert.deepEqual(stalled.apply(dir, rows, null), []);
});
```

2. Run it and watch it fail:

```
node --test tests/stalled.test.js
```

Expected: the three new tests fail (`stalled.apply is not a function`, no card on disk); the five from Task 1 still pass.

3. Write the minimal implementation. In `scripts/stalled.js`, under `const handoff = require('../lib/handoff.js');`, add:

```js
const docs = require('../lib/docs.js');
```

In `scripts/stalled.js`, after `function summary(rows) { … }`, add:

```js
// The card of every 補卡 row, filed by record.js fileClosing — the call
// task.js down makes on every stand-down (共用介面 `record.js` 寫卡時機).
// `project` overrides where the records are committed; the card itself is
// written beside the handoffs under `root` as fileClosing always does.
function apply(root, rows, project) {
    const record = require('./record.js');
    const lines = [];
    for (const r of rows) {
        if (r.kind !== '補卡' || !r.entry) continue;
        const { sessionId, data } = r.entry;
        const projectRoot = project || docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
        for (const l of record.fileClosing({ root, projectRoot, sessionId, data })) lines.push(r.slug + ' ' + l);
    }
    return lines;
}
```

In `scripts/stalled.js`, in `main`, replace the last line `return { code: 0, text: rowsText(rows) + summary(rows) + '\nstalled: wrote ' + out };` with:

```js
    const filed = values.apply ? apply(root, rows, values.project ? path.resolve(values.project) : null) : [];
    return { code: 0, text: rowsText(rows) + summary(rows) + '\nstalled: wrote ' + out + filed.map((l) => '\n' + l).join('') };
```

In `scripts/stalled.js`, replace `module.exports = { scan, rowsText };` with:

```js
module.exports = { scan, rowsText, apply };
```

4. Run it and watch it pass:

```
node --test tests/stalled.test.js
```

Expected: `# pass 8`、`# fail 0`.

5. Commit:

```
git add scripts/stalled.js tests/stalled.test.js
git commit -m "feat: stalled.js --apply files the card of a task merged but never landed" -m "Fankeel-Req: R8"
```

6. 真跑一次（F1、F2 已落地；先 `grep -n "狀態：" lib/taskcard.js` 有結果才跑）。sessions 與 build 目錄在主 checkout，卡 commit 進本 worktree 的分支，跟著 land 一起併：

```
node scripts/stalled.js --root F:/ymlab/fankeel --project F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 --session 75b346b5-ee60-4607-b2d0-6813056b6048 --out F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/stalled.md --apply
```

Expected: stdout 有 `stalled: <n> — 補卡 <a>、有未併 commit <b>、判不出 <c>`，`a + b + c = n`；每個補卡列下有一行 `<slug> record: docs/90-agent/records/<slug>/card.md committed` 或 `unchanged`；`git -C F:/ymlab/fankeel status --porcelain .fankeel/sessions` 沒有輸出（session 一個都沒動）。回報裡寫下 `n`、`a`、`b`、`c` 和新增的 `docs: task-… task card` commit 數；「有未併 commit」「判不出」的列留在 `stalled.md`，land 時交給使用者，不在這裡處理。

## Coverage

| R | promise | task |
|---|---|---|
| R8 | 沒走到 land 的任務（2026-11-10 以後 `.fankeel/build` 有目錄、沒有 land 報告的）逐個對 `.fankeel/sessions` 與分支：分支已併進 main 只缺紀錄的，補 `land: not recorded` 卡（R13）；分支有沒併的 commit 的，列進給使用者的清單附 commit 數與分支名；其他一律列進清單。agent 不 clear 任何一個。 | Task 1, Task 2 |
