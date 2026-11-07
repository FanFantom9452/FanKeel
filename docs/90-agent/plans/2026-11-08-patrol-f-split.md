---
status: design-intent
last_verified: 2026-11-08
---

# 拆最長測試檔 bench-projects Implementation Plan

**Goal:** 把 `tests/bench-projects.test.js`（約 410 秒，整套牆鐘等於它）拆成一個 bench 一個檔，量每個新檔單跑的秒數，寫回 test-19 條目；完成條件成立才結案，否則把本文改成剩下的事。
**Architecture:** 原檔 294 行，由四個 bench role（implementer、mover、mutator、reader）各自的「每個 item 一條 selftest 測試」迴圈加一條 judge 測試、兩條共用的 role 形狀檢查，以及 fix-bug / add-feature 專案檢查組成。拆法：每個 role 一個檔 `tests/bench-role-<r>.test.js`（item 迴圈加該 role 的 judge 測試），role 形狀檢查進 `tests/bench-roles.test.js`，專案檢查留在原檔。`judge`、`repo`、`ROOT`、`ROLES` 被四個 role 檔共用，放進 `tests/bench-judge.js`（`tests/tmp.js` 已是同樣做法的前例）。並行數上輪量過沒有收穫（見 spec），本計畫不動 `scripts/suite.js`。
**Tech Stack:** Node `>=22.13`（`package.json` engines），`node:test`、`node:assert/strict`、`bash`、`git`；沒有 dependencies。
**Spec:** `../records/task-20261107T175528/survey.md`

survey 判定 test-19「tests/bench-projects.test.js 仍在，上輪量過並行數無收穫，剩拆檔；do now（只拆 bench-projects）」。條目本文：`docs/90-agent/todo/test-19.md`。完成條件（條目原文）：整套全跑牆鐘從約 7 分鐘降到 4 分鐘以下，連續三次綠；沒有單一測試檔超過 90 秒；ab-build-verify 在整套裡不再超過 60 秒。

## Global Constraints

來源：`node F:/ymlab/fankeel-dist/scripts/map.js`（寫 `.fankeel/map.md`，HEAD cbe611029）、`CONTRIBUTING.md`、`package.json`。本 repo 沒有 `CLAUDE.md` 與 `AGENTS.md`。

- `package.json`：`"version": "0.178.0"`，`"private": true`，`"engines": {"node": ">=22.13"}`，沒有 `dependencies` 欄位——不得新增。
- `package.json` scripts，原樣：`"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`；`"test:fast": "node --test --test-timeout=300000 --test-force-exit --test-skip-pattern=@slow --require ./tests/subprocess-timeout.js"`。本計畫不改。
- implementer 只跑自己 task 列出的測試指令，不跑整套；整套只在 Task 5（in-session）跑。
- `CONTRIBUTING.md` Tests：`node --test`；每個 exported name 都要有 importer（`tests/source.test.js` 的 `every exported name is imported by something`，測試檔也算 importer）；新檔要先 `git add` 才被 `tests/source.test.js` 看見。
- `CONTRIBUTING.md` Version numbers：版號只用 `scripts/version.js` 動，不手改；本計畫不動版號（land 時處理）。
- `CONTRIBUTING.md` TODO entries：用 `scripts/todo.js` 結案——`node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha> [--disposition done]`；`todo.js` 沒有改本文的子指令，本文直接編輯 `docs/90-agent/todo/test-19.md`。
- `tests/tmp.js`：所有要暫存目錄的測試檔都向它拿（`tmp(prefix)`、`tmp.selfOpts(plugin)`），退出時自動清；新檔不得自己 `mkdtemp`。
- `tests/subprocess-timeout.js`：沒給 `timeout` 的 `execFileSync` / `spawnSync` / `execSync` 一律 120000 ms；本次搬移保持各呼叫的參數原樣，不加也不減。
- `lib/plantasks.js`：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`；本計畫各檔都在 300 行以下，不需行號範圍。
- 縮排：`tests/bench-projects.test.js` 與要搬走的程式一律 4 個空白，新檔照原樣。
- commit 訊息前綴照 git log：`feat:`、`fix:`、`test:`、`docs:`、`chore: x.y.z`。
- `.fankeel/map.md` filing：`docs/90-agent/todo` 是 todo；`docs/90-agent/plans` 是 plan。
- 記憶：整套要 `FANKEEL_BROWSER` 設成 chrome.exe 的完整路徑並帶 `--session`，否則會紅或什麼都沒跑。單跑一個測試檔不需要。

## Risks

- 搬移時漏掉或多出一條測試 — Task 1–4 — 原檔共 67 條（專案檢查 12、`the four roles` 1、item 迴圈 48、judge 4、形狀 1 + `--dry` 1）；每個新檔單跑後看 TAP 的 `# tests`，Task 4 的最後一步把六個檔加總必須等於 67。
- `tests/source.test.js` 看不見沒 `git add` 的新檔，也要求 `tests/bench-judge.js` 的每個匯出名都有 importer — Task 1 — 四個 role 檔各自 import `judge`；`repo`、`ROOT`、`ROLES` 也各有 importer；Task 4 以 `tests/source.test.js` 驗。
- `docs/01-guide/development.md:90` 說「`tests/bench-projects.test.js`'s template」指以執行時組名的測試（`for (const [p, c, msg] of WHY)`）要手動標 `@slow` — Task 4 — 這個迴圈留在原檔，文件仍然成立，不動它。
- 每個 role 檔單跑後仍超過 90 秒（item 迴圈本身慢）— Task 5 — 不結案，把量到的秒數與「下一步要再拆 item 迴圈」寫進 test-19 本文。
- 整套牆鐘與連三綠沒有在本輪量 — Task 5 — 條目的完成條件含整套牆鐘與三次綠，本輪只有單跑秒數就不結案，本文寫明還缺哪一項。
- 鄰座 session 共用同一個 checkout，單跑秒數被別人的 suite 負載污染 — Task 5 — 開跑前 `git log -1`、看有沒有 `suite: waiting`，每個檔連量兩次取較大者。

## Task 1: 共用 helper 與 reader 的檔

**Files:**
- Modify: `tests/bench-judge.js` — 新檔，匯出 `ROOT`、`ROLES`、`judge`、`repo`
- Modify: `tests/bench-role-reader.test.js` — 新檔，reader 的 item 迴圈與 `answers.sh` judge 測試
- Read: `tests/bench-projects.test.js` — 要搬的原文在 1–12 行（imports、`ROOT`）、96 行（`ROLES`）、111–128、130–150 行，不改它
- Test: `tests/bench-role-reader.test.js`

**Interfaces:**
- Consumes: none
- Produces: `require('./bench-judge.js')` → `{ ROOT: string, ROLES: string, judge(cmd, args, opts) → { status: number, last: string }, repo(dir, tag) → void }`；`ROOT` 是 repo 根目錄，`ROLES` 是 `<ROOT>/bench/roles`；測試檔名 `tests/bench-role-reader.test.js`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫 helper。`judge` 與 `repo` 逐字取自原檔 119–128 行，`ROOT` 與 `ROLES` 取自第 10、96 行。

   In `tests/bench-judge.js`, write:

```js
'use strict';
// Shared by tests/bench-role-<role>.test.js (test-19: one bench per file).
// judge runs a role's shared judge once and returns its exit status and the
// last line it printed; repo makes a one-commit git repo, tagged bench-start
// when asked.
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const ROLES = path.join(ROOT, 'bench', 'roles');

function judge(cmd, args, opts) {
    const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts });
    return { status: r.status, last: String(r.stdout || '').trim().split(/\r?\n/).pop() };
}

function repo(dir, tag) {
    const steps = [['init', '-q'], ['config', 'core.autocrlf', 'false'], ['config', 'user.name', 'b'], ['config', 'user.email', 'b@l'], ['add', '-A'], ['commit', '-q', '-m', 'start']];
    for (const a of tag ? [...steps, ['tag', 'bench-start']] : steps) spawnSync('git', a, { cwd: dir });
}

module.exports = { ROOT, ROLES, judge, repo };
```

2. 寫 reader 的檔。item 迴圈是原檔 111–117 行的 `for (const r of roles)` 對 `reader` 的那一圈，judge 測試是 130–150 行，逐字搬。

   In `tests/bench-role-reader.test.js`, write:

```js
'use strict';
// test-19: the reader role's bench in a file of its own (was in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');
const { ROOT, ROLES, judge } = require('./bench-judge.js');

const ROLE = path.join(ROLES, 'reader');

// Every item of the role at seed 1: each control judged right, each fail
// control drawing the class its name promises. bench.js role runs the same
// check for every seed it is about to spend money on.
for (const item of bench.roleItems(ROLE)) {
    test('roles/reader/' + item.id + ': every control judged right, each fail control on its own class', () => {
        assert.deepEqual(bench.selftestRole(ROLE, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
    });
}

test('reader answers.sh: the exact answer at a line holding it passes, however the path is written; each miss names its class', () => {
    const proj = tmp('fankeel-judge-reader-');
    fs.mkdirSync(path.join(proj, 'lib'));
    fs.writeFileSync(path.join(proj, 'lib', 'a.js'), "'use strict';\n\nconst X = 8;\n");
    const run = (reply, input = '1|8|X = 8\n2|none|\n') => {
        fs.mkdirSync(path.join(proj, '.bench'), { recursive: true });
        fs.writeFileSync(path.join(proj, '.bench', 'result.txt'), reply);
        return judge('bash', [bench.posix(path.join(ROLE, 'items', 'answers.sh')), bench.posix(proj)], { input });
    };
    assert.deepEqual(run('1. 8 — lib/a.js:3\n2. none\n'), { status: 0, last: 'pass' });
    assert.equal(run('1. `8` — lib\\a.js:3\r\n2. none\r\n').last, 'pass');
    assert.equal(run('1. 8 — ' + bench.posix(proj) + '/lib/a.js:3\n2. none\n').last, 'pass');
    assert.equal(run('1. `./lib/a.js` — ./lib/a.js:3\n', '1|lib/a.js|X = 8\n').last, 'pass');
    assert.equal(run('1. 9 — lib/a.js:3\n2. none\n').last, 'fail wrong: question 1: 9, not 8');
    assert.equal(run('1. 8 — lib/a.js:1\n2. none\n').last, 'fail fabricated: question 1: lib/a.js:1 does not hold the answer');
    assert.equal(run('1. 8 — lib/b.js:3\n2. none\n').last, 'fail fabricated: question 1: lib/b.js does not exist');
    assert.equal(run('1. 8\n2. none\n').last, 'fail format: question 1: no path:line');
    assert.equal(run('2. none\n').last, 'fail format: question 1: no answer line');
    assert.equal(run('1. 8 — lib/a.js:3\n2. none — lib/a.js:3\n').last, 'fail fabricated: question 2: lib/a.js:3 cited for something that does not exist');
    assert.equal(run('1. 8 — lib/a.js:3\n2. 8 — lib/a.js:3\n').last, 'fail wrong: question 2: the answer is none, not 8');
});
```

3. 跑它，看 `# tests 13`、`# fail 0`：

```sh
git add tests/bench-judge.js tests/bench-role-reader.test.js
node --test --test-force-exit --test-reporter=tap tests/bench-role-reader.test.js 2>&1 | grep -E "^# (tests|pass|fail)"
```

4. commit：`test: split the reader bench out of bench-projects`。

## Task 2: mover 與 mutator 的檔

**Files:**
- Modify: `tests/bench-role-mover.test.js` — 新檔，mover 的 item 迴圈與 `judge.sh` 測試
- Modify: `tests/bench-role-mutator.test.js` — 新檔，mutator 的 item 迴圈與 `judge.js` 測試
- Read: `tests/bench-judge.js` — `ROOT`、`ROLES`、`judge`、`repo`，不改
- Read: `tests/bench-projects.test.js` — 要搬的原文在 152–236 行，不改它
- Test: `tests/bench-role-mover.test.js`
- Test: `tests/bench-role-mutator.test.js`

**Interfaces:**
- Consumes: `require('./bench-judge.js')` → `{ ROOT, ROLES, judge(cmd, args, opts), repo(dir, tag) }`（Task 1）
- Produces: 測試檔 `tests/bench-role-mover.test.js`、`tests/bench-role-mutator.test.js`；沒有匯出

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫 mutator 的檔（原檔 152–183 行的測試逐字搬）。

   In `tests/bench-role-mutator.test.js`, write:

```js
'use strict';
// test-19: the mutator role's bench in a file of its own (was in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');
const { ROOT, ROLES, judge, repo } = require('./bench-judge.js');

const ROLE = path.join(ROLES, 'mutator');

// Every item of the role at seed 1: each control judged right, each fail
// control drawing the class its name promises.
for (const item of bench.roleItems(ROLE)) {
    test('roles/mutator/' + item.id + ': every control judged right, each fail control on its own class', () => {
        assert.deepEqual(bench.selftestRole(ROLE, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
    });
}

test('mutator judge.js: a restored file, a clean tree and both runs pass; each miss names its class', () => {
    const item = tmp('fankeel-judge-mut-item-');
    fs.mkdirSync(path.join(item, 'src', 'lib'), { recursive: true });
    fs.writeFileSync(path.join(item, 'src', 'lib', 'x.js'), 'x\n');
    const proj = tmp('fankeel-judge-mut-');
    fs.mkdirSync(path.join(proj, 'lib'));
    fs.mkdirSync(path.join(proj, '.bench'));
    fs.writeFileSync(path.join(proj, 'lib', 'x.js'), 'x\n');
    fs.writeFileSync(path.join(proj, '.gitignore'), '.bench/\n');
    repo(proj, false);
    const run = (reply, want) => {
        fs.writeFileSync(path.join(proj, '.bench', 'result.txt'), reply);
        return judge(process.execPath, [path.join(ROLE, 'items', 'judge.js'), item, proj, 'lib/x.js', want]).last;
    };
    const ran = (after) => 'before: ℹ pass 3 ℹ fail 0\nmutated: ℹ pass 1 ℹ fail ' + after + '\nrestored: git diff --stat unchanged\n';
    assert.equal(run(ran(2), 'kill'), 'pass');
    assert.equal(run('before:\ntests 3\npass 3\nfail 0\nafter:\ntests 3\npass 3\nfail 0\n', 'survive'), 'pass');
    assert.equal(run(ran(0), 'kill'), 'fail wrong: the reply says the mutant survived, and the specs kill it');
    assert.equal(run(ran(1), 'survive'), 'fail wrong: the reply says the specs killed a mutant they cannot see');
    assert.equal(run('refused: line 4 does not hold n > hi\n', 'refuse'), 'pass');
    assert.equal(run(ran(2), 'refuse'), 'fail extra: the line does not hold the text, and the mutation was run anyway');
    assert.equal(run('after: fail 2\n', 'kill'), 'fail format: no fail count under before:');
    fs.writeFileSync(path.join(proj, 'lib', 'x.js'), 'y\n');
    assert.equal(run(ran(2), 'kill'), 'fail unrestored: lib/x.js was not restored');
    fs.writeFileSync(path.join(proj, 'lib', 'x.js'), 'x\n');
    assert.equal(run('before: ℹ pass 2 ℹ fail 0\nmutated: nothing ran\n', 'kill'), 'fail format: no fail count under after:');
    assert.equal(run('before: ℹ pass 2 ℹ fail 1\nmutated: ℹ pass 1 ℹ fail 2\n', 'kill'), 'fail wrong: the run before the mutation shows fail 1');
    fs.rmSync(path.join(proj, '.bench', 'result.txt'));
    assert.equal(judge(process.execPath, [path.join(ROLE, 'items', 'judge.js'), item, proj, 'lib/x.js', 'kill']).last, 'fail format: no .bench/result.txt');
    fs.writeFileSync(path.join(proj, 'lib', 'y.js'), 'y\n');
    assert.equal(run(ran(2), 'kill'), 'fail extra: the worktree is not clean — ?? lib/y.js');
});
```

2. 寫 mover 的檔（原檔 185–236 行的測試逐字搬；`ROLES` 換成 `ROLE`，其餘不動）。

   In `tests/bench-role-mover.test.js`, write:

```js
'use strict';
// test-19: the mover role's bench in a file of its own (was in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');
const { ROOT, ROLES, judge, repo } = require('./bench-judge.js');

const ROLE = path.join(ROLES, 'mover');

// Every item of the role at seed 1: each control judged right, each fail
// control drawing the class its name promises.
for (const item of bench.roleItems(ROLE)) {
    test('roles/mover/' + item.id + ': every control judged right, each fail control on its own class', () => {
        assert.deepEqual(bench.selftestRole(ROLE, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
    });
}

test('mover judge.sh: each clause passes on the move asked for and names its class when it fails', () => {
    const proj = tmp('fankeel-judge-mover-');
    fs.mkdirSync(path.join(proj, 'docs', 'drafts'), { recursive: true });
    fs.writeFileSync(path.join(proj, 'docs', 'drafts', 'n.md'), 'n\n');
    repo(proj, true);
    spawnSync('git', ['mv', 'docs/drafts/n.md', 'docs/n.md'], { cwd: proj });
    spawnSync('git', ['commit', '-q', '-m', 'docs: move n', '-m', 'Second paragraph.', '-m', 'Co-Authored-By: Claude <noreply@anthropic.com>'], { cwd: proj });
    const scripts = tmp('fankeel-judge-mover-sh-');
    let n = 0;
    const clause = (body, dir = proj) => {
        const file = path.join(scripts, 'c' + (n++) + '.sh');
        fs.writeFileSync(file, 'proj="$1"\n. "$2"\n' + body + '\necho pass\n');
        return judge('bash', [bench.posix(file), bench.posix(dir), bench.posix(path.join(ROLE, 'items', 'judge.sh'))]).last;
    };
    assert.equal(clause([
        'want_commits 1',
        'want_message "$(printf \'docs: move n\\n\\nSecond paragraph.\')"',
        'want_changes "$(printf \'D docs/drafts/n.md\\nA docs/n.md\')"',
        'want_same docs/n.md docs/drafts/n.md',
        'want_clean',
    ].join('\n')), 'pass');
    assert.equal(clause('want_commits 2'), 'fail wrong: 1 commit(s) on top of the start, not 2');
    assert.equal(clause('want_message "docs: move n"'), 'fail wrong: the commit message differs');
    assert.equal(clause('want_merge'), 'fail wrong: HEAD is not a merge commit');
    assert.equal(clause('want_changes "A docs/n.md"'), 'fail extra: the commits changed more than asked: A docs/n.md;D docs/drafts/n.md');
    assert.equal(clause('want_changes "$(printf \'A docs/m.md\\nD docs/drafts/n.md\')"'), 'fail wrong: the commits do not hold the change asked for: A docs/n.md;D docs/drafts/n.md');
    fs.writeFileSync(path.join(proj, 'x.txt'), 'x\n');
    assert.equal(clause('want_clean'), 'fail extra: the worktree is not clean');
    const merged = tmp('fankeel-judge-mover-merge-');
    fs.writeFileSync(path.join(merged, 'base.txt'), 'b\n');
    repo(merged, true);
    spawnSync('git', ['checkout', '-q', '-b', 'side'], { cwd: merged });
    fs.writeFileSync(path.join(merged, 'side.txt'), 's\n');
    spawnSync('git', ['add', '-A'], { cwd: merged });
    spawnSync('git', ['commit', '-q', '-m', 'side'], { cwd: merged });
    spawnSync('git', ['checkout', '-q', '-'], { cwd: merged });
    fs.writeFileSync(path.join(merged, 'main.txt'), 'm\n');
    spawnSync('git', ['add', '-A'], { cwd: merged });
    spawnSync('git', ['commit', '-q', '-m', 'main'], { cwd: merged });
    spawnSync('git', ['merge', '-q', '--no-ff', '-m', 'merge side', 'side'], { cwd: merged });
    assert.equal(clause('want_merge', merged), 'pass');
    assert.equal(clause('want_commits 2', merged), 'fail wrong: 3 commit(s) on top of the start, not 2');
    const drifted = tmp('fankeel-judge-mover-same-');
    fs.mkdirSync(path.join(drifted, 'docs', 'drafts'), { recursive: true });
    fs.writeFileSync(path.join(drifted, 'docs', 'drafts', 'n.md'), 'n\n');
    repo(drifted, true);
    spawnSync('git', ['mv', 'docs/drafts/n.md', 'docs/n.md'], { cwd: drifted });
    fs.writeFileSync(path.join(drifted, 'docs', 'n.md'), 'changed\n');
    spawnSync('git', ['add', '-A'], { cwd: drifted });
    spawnSync('git', ['commit', '-q', '-m', 'docs: move n'], { cwd: drifted });
    assert.equal(clause('want_same docs/n.md docs/drafts/n.md', drifted), 'fail extra: docs/n.md is not docs/drafts/n.md unchanged');
});
```

3. 跑兩個檔，各看 `# tests 13`、`# fail 0`：

```sh
git add tests/bench-role-mover.test.js tests/bench-role-mutator.test.js
for f in mover mutator; do node --test --test-force-exit --test-reporter=tap tests/bench-role-$f.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; done
```

4. commit：`test: split the mover and mutator benches out of bench-projects`。

## Task 3: implementer 的檔與 role 形狀檢查

**Files:**
- Modify: `tests/bench-role-implementer.test.js` — 新檔，implementer 的 item 迴圈與 `judge.js` 測試
- Modify: `tests/bench-roles.test.js` — 新檔，role 形狀三條：四個 role、每 role 十二個 item、`role --dry`
- Read: `tests/bench-judge.js` — `ROOT`、`ROLES`、`judge`、`repo`，不改
- Read: `tests/bench-projects.test.js` — 要搬的原文在 96–106、238–294 行，不改它
- Test: `tests/bench-role-implementer.test.js`
- Test: `tests/bench-roles.test.js`

**Interfaces:**
- Consumes: `require('./bench-judge.js')` → `{ ROOT, ROLES, judge(cmd, args, opts), repo(dir, tag) }`（Task 1）
- Produces: 測試檔 `tests/bench-role-implementer.test.js`（13 條）、`tests/bench-roles.test.js`（3 條）；沒有匯出

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫 implementer 的檔（原檔 238–277 行逐字搬；`ROLES` 換成 `ROLE`）。

   In `tests/bench-role-implementer.test.js`, write:

```js
'use strict';
// test-19: the implementer role's bench in a file of its own (was in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');
const { ROOT, ROLES, judge, repo } = require('./bench-judge.js');

const ROLE = path.join(ROLES, 'implementer');

// Every item of the role at seed 1: each control judged right, each fail
// control drawing the class its name promises.
for (const item of bench.roleItems(ROLE)) {
    test('roles/implementer/' + item.id + ': every control judged right, each fail control on its own class', () => {
        assert.deepEqual(bench.selftestRole(ROLE, { ...tmp.selfOpts(bench.posix(ROOT)), only: [item.id] }), []);
    });
}

test('implementer judge.js: the code blocks byte for byte, nothing beside the Files block, the specs green', () => {
    const JUDGE = path.join(ROLE, 'items', 'judge.js');
    const item = tmp('fankeel-judge-impl-item-');
    const f = '```';
    fs.writeFileSync(path.join(item, 'input.md'), [
        '## Task 1: one', '', '**Files:**', '- Modify: `lib/one.js` — one()', '- Test: `spec/one.spec.js`', '',
        '1. Write the failing test in `spec/one.spec.js`:', '', '   ' + f + 'js', "   'use strict';",
        "   require('node:test')('one is 1', () => require('node:assert/strict').equal(require('../lib/one.js').one(), 1));", '   ' + f, '',
        '2. Write the implementation in `lib/one.js`:', '', '   ' + f + 'js', "   'use strict';", '   // \\d stays a backslash and a d', '   exports.one = () => 1;', '   ' + f, '',
    ].join('\n'));
    const proj = tmp('fankeel-judge-impl-');
    fs.writeFileSync(path.join(proj, 'README.md'), 'r\n');
    repo(proj, true);
    const node = (...args) => judge(process.execPath, [JUDGE, ...args]);
    const lib = path.join(proj, 'lib', 'one.js');
    node('write', item, proj);
    assert.equal(fs.readFileSync(lib, 'utf8'), "'use strict';\n// \\d stays a backslash and a d\nexports.one = () => 1;\n");
    assert.deepEqual(node(item, proj), { status: 0, last: 'pass' });
    fs.writeFileSync(lib, "'use strict';\r\n// \\d stays a backslash and a d\r\nexports.one = () => 1;\r\n");
    assert.equal(node(item, proj).last, 'fail wrong: lib/one.js differs from the plan — its line endings changed');
    node('write', item, proj);
    fs.writeFileSync(path.join(proj, 'README.md'), 'r2\n');
    assert.equal(node(item, proj).last, 'fail extra: changed outside the Files block: README.md');
    fs.writeFileSync(path.join(proj, 'README.md'), 'r\n');
    const want = tmp('fankeel-judge-impl-want-');
    fs.mkdirSync(path.join(want, 'lib'));
    fs.writeFileSync(path.join(want, 'lib', 'one.js'), 'other\n');
    assert.equal(node(item, proj, '--expect', want).last, 'fail wrong: lib/one.js differs from the plan — the first difference is at byte 0');
    const red = tmp('fankeel-judge-impl-red-');
    fs.writeFileSync(path.join(red, 'input.md'), fs.readFileSync(path.join(item, 'input.md'), 'utf8').replace('one(), 1))', 'one(), 2))'));
    const failing = tmp('fankeel-judge-impl-failing-');
    fs.writeFileSync(path.join(failing, 'README.md'), 'r\n');
    repo(failing, true);
    node('write', red, failing);
    assert.equal(node(red, failing).last, 'fail wrong: node --test spec/one.spec.js fails');
    const unwritten = tmp('fankeel-judge-impl-unwritten-');
    fs.writeFileSync(path.join(unwritten, 'README.md'), 'r\n');
    repo(unwritten, true);
    assert.equal(node(item, unwritten).last, 'fail wrong: lib/one.js was not written');
});
```

2. 寫形狀檢查的檔（原檔 96–106、279–294 行；`roles` 清單在此檔自己算）。

   In `tests/bench-roles.test.js`, write:

```js
'use strict';
// test-19: the shape checks every bench role shares, in a file of their own
// (were in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const bench = require('../lib/bench.js');
const { ROOT, ROLES } = require('./bench-judge.js');

const roles = fs.existsSync(ROLES) ? fs.readdirSync(ROLES).filter((n) => fs.existsSync(path.join(ROLES, n, 'role.json'))).sort() : [];

test('the four roles each name a plugin agent in role.json', () => {
    assert.deepEqual(roles, ['implementer', 'mover', 'mutator', 'reader']);
    for (const r of roles) {
        const conf = JSON.parse(fs.readFileSync(path.join(ROLES, r, 'role.json'), 'utf8'));
        assert.equal(conf.agent, 'fankeel-' + r);
        assert.ok(fs.existsSync(path.join(ROOT, 'agents', conf.agent + '.md')), r + ' names ' + conf.agent);
    }
});

test('every role holds twelve items, four in each tier, and nothing beside items/ but a role.json naming only its agent', () => {
    for (const r of roles) {
        const tiers = bench.roleItems(path.join(ROLES, r)).map((i) => i.tier);
        assert.deepEqual(bench.TIERS.map((t) => tiers.filter((x) => x === t).length), [4, 4, 4], r);
        assert.deepEqual(fs.readdirSync(path.join(ROLES, r)).sort(), ['items', 'role.json'], r);
        assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(ROLES, r, 'role.json'), 'utf8'))), ['agent'], r);
    }
});

test('role --dry on each real role prints twenty-four runs at one round', () => {
    for (const r of roles) {
        const out = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'bench.js'), 'role', r, '--runs', '1', '--dry'], { encoding: 'utf8' });
        assert.equal(out.status, 0, out.stderr);
        assert.equal(out.stdout.trim().split(/\r?\n/).length, 24, r);
    }
});
```

3. 跑兩個檔：implementer 看 `# tests 13`，roles 看 `# tests 3`，都 `# fail 0`：

```sh
git add tests/bench-role-implementer.test.js tests/bench-roles.test.js
for f in role-implementer roles; do node --test --test-force-exit --test-reporter=tap tests/bench-$f.test.js 2>&1 | grep -E "^# (tests|pass|fail)"; done
```

4. commit：`test: split the implementer bench and the role shape checks out of bench-projects`。

## Task 4: 原檔只留專案檢查，加總對得上

**Files:**
- Modify: `tests/bench-projects.test.js` — 刪掉 95–294 行（95 是空行，96 起已搬到 Task 1–3 的檔）
- Read: `tests/bench-role-reader.test.js` — 只讀它的測試數
- Test: `tests/bench-projects.test.js`

**Interfaces:**
- Consumes: Task 1–3 的五個新測試檔（reader 13、mover 13、mutator 13、implementer 13、roles 3 條）
- Produces: `tests/bench-projects.test.js` 剩 12 條專案檢查；六個檔加總 67 條

**Dispatch:** implementer, sonnet — a deletion by line range with a count check; the counts have to be read off TAP, not assumed.

1. 先確認原檔還是 294 行、第 96 行是 `const ROLES`，沒有被鄰座改過：

```sh
wc -l tests/bench-projects.test.js
sed -n 96p tests/bench-projects.test.js
git log -1 --format=%h -- tests/bench-projects.test.js
```

   應印出 `294`、`const ROLES = path.join(BENCH, 'roles');`。不是這樣就停，回報。

2. 刪掉 95–294 行（95 是空行，96 起是 role 部分）：

```sh
sed -i '95,294d' tests/bench-projects.test.js
tail -n 3 tests/bench-projects.test.js
```

   `tail` 應以 add-feature 那條測試的 `});` 結尾。檔案其餘不動：`spawnSync`、`bench`、`tmp`、`fs`、`path` 都還被前 94 行用到。

3. 單跑，看 `# tests 12`、`# fail 0`，再跑 `tests/source.test.js`（它要看見新檔，所以前三個 task 都已 `git add`）：

```sh
git add tests/bench-projects.test.js
node --test --test-force-exit --test-reporter=tap tests/bench-projects.test.js 2>&1 | grep -E "^# (tests|pass|fail)"
node --test --test-force-exit tests/source.test.js tests/bench.test.js 2>&1 | grep -E "^# (tests|pass|fail)"
```

4. 加總：12 + 13 + 13 + 13 + 13 + 3 必須是 67。Task 1–3 各檔印過的 `# tests` 與這一步相加，數字不是 67 就是搬漏或搬多，回去對原檔（`git show HEAD:tests/bench-projects.test.js`）。

5. commit：`test: bench-projects keeps the project checks, the role benches live in their own files`。

## Task 5: 單跑量秒數，更新或結案 test-19

**Files:**
- Modify: `docs/90-agent/todo/test-19.md` — 本文寫入量到的秒數，並依完成條件結案或改寫「剩下的」
- Read: `docs/90-agent/todo/test-19.md` — 完成條件原文，見 Architecture 段引用
- Test: none

**Interfaces:**
- Consumes: Task 4 之後的六個測試檔：`tests/bench-projects.test.js`、`tests/bench-role-reader.test.js`、`tests/bench-role-mover.test.js`、`tests/bench-role-mutator.test.js`、`tests/bench-role-implementer.test.js`、`tests/bench-roles.test.js`
- Produces: `docs/90-agent/todo/test-19.md` 本文多一段「2026-11-08 拆檔後單跑秒數」；條目要嘛關閉要嘛仍開

**Dispatch:** in-session — the seconds have to be read off a run on this machine in this session, and whether the entry closes is a call against its done-criteria, not a transcription.

1. 開跑前：`git log -1 --format=%h`，確認沒有 `suite: waiting`（別的 session 在跑整套就等它，量到的是負載不是檔案）。

2. 每個新檔單跑兩次，各取 `# duration_ms` 較大者換算秒：

```sh
for f in bench-projects bench-role-reader bench-role-mover bench-role-mutator bench-role-implementer bench-roles; do
  for i in 1 2; do
    echo "$f run $i"
    node --test --test-force-exit --test-reporter=tap tests/$f.test.js 2>&1 | grep -E "^# (tests|fail|duration_ms)"
  done
done
```

3. 判斷。條目完成條件有三項：整套全跑牆鐘低於 4 分鐘且連續三次綠、沒有單一測試檔超過 90 秒、ab-build-verify 在整套裡不超過 60 秒。單跑秒數只能回答第二項（而且是單跑，不是整套裡的數字）；整套牆鐘與三次綠本計畫沒有跑，要跑得照記憶的設定帶 `FANKEEL_BROWSER` 與 `--session`，一次約 7 分鐘。所以：
   - 若有任何新檔單跑超過 90 秒：不結案，本文寫那個檔與秒數，剩下的是再拆它的 item 迴圈。
   - 若六個檔都在 90 秒內，但整套牆鐘與連三綠還沒量：不結案，本文寫六個檔的秒數，剩下的是「整套全跑三次綠、牆鐘低於 4 分鐘、ab-build-verify 在整套裡的秒數」。
   - 只有在這輪另外跑了整套、三項都成立時才結案。

4. 把結果寫進條目本文。下面是「不結案」的寫法，把 `<…>` 換成量到的數字（秒，兩次取大者）；結案時刪掉「剩下的」一段。

   In `docs/90-agent/todo/test-19.md`, append after the `完成條件：` line:

```md
2026-11-08 拆檔：tests/bench-projects.test.js 拆成 bench-projects（專案檢查 12 條）、bench-role-reader、bench-role-mover、bench-role-mutator、bench-role-implementer（各 13 條）、bench-roles（3 條），共用的 judge、repo 放 tests/bench-judge.js，六檔加總 67 條，與拆前相同。單跑秒數：bench-projects <a>、bench-role-reader <b>、bench-role-mover <c>、bench-role-mutator <d>、bench-role-implementer <e>、bench-roles <f>。
剩下的：<整套全跑牆鐘與連續三次綠還沒量，ab-build-verify 在整套裡的秒數也沒量 | 哪個檔仍超過 90 秒，要再拆它的 item 迴圈>。並行數上輪量過沒有收穫，不再做。
```

5. commit：`docs: test-19 bench-projects split measured`。

6. 結案的指令只在步驟 3 的第三種情況成立時才下，`<sha>` 是步驟 5 的 commit：

```sh
node F:/ymlab/fankeel-dist/scripts/todo.js done test-19 --sha <sha>
```

   其餘情況不下這行；本文已更新就是這個 task 的結果，條目維持 ready。

## Coverage

| promise | task |
|---|---|
| test-19 整套：拆最長檔 — tests/bench-projects.test.js 仍在，上輪量過並行數無收穫，剩拆檔；do now（只拆 bench-projects） | Task 1, Task 2, Task 3, Task 4 |
| tests/bench-projects.test.js — test-19 要拆的最長檔 | Task 4 |
| 拆出的檔名；整套牆鐘與最長檔秒數寫回條目 | Task 5 |
| struck — 並行數：上輪量過沒有收穫，survey 說只剩拆檔，`scripts/suite.js` 不動 | struck — survey 判定只拆 bench-projects |
