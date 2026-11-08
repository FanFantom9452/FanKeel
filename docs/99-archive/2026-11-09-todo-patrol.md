---
status: current
last_verified: 2026-11-09
---

# TODO 盤點第二輪 Implementation Plan

**Goal:** 關閉這次盤點使用者核准的條目裡，邊界清楚且今天做得完的五條（station-82、commit-6、brief-10、test-21、station-81）的完成條件。
**Architecture:** 五條互不相干的小修。`.gitignore` 由寫檔的人自己宣告；`Fankeel-Task` trailer 改用 `task-<started>`，`commit.js` 與 `land.js` 共用一個組字函式；brief 測試改用參考根量長度並降低 `TASK_FLOOR`；手機細節按鈕補 click 測試；statusline 實測由使用者動手，放最後。
**Tech Stack:** Node `>=22.13`，內建 `node --test`，無第三方依賴；Claude Code 2.1.319。
**Spec:** ../records/task-20261108T191719/survey.md

## Global Constraints

- `package.json` 沒有 `dependencies`，`node_modules/` 不存在：不新增依賴；只用 Node 內建模組。
- engines：`node >=22.13`（`package.json`）。
- 測試用 `node --test <file>`；`npm test` 帶 `--test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；`npm run test:fast` 跳過名稱含 `@slow` 的測試（`package.json`）。
- 實作者只跑自己的測試檔，不跑全套。
- 暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`，不直接建 `os.tmpdir()` 下的目錄（`tests/commit-format.test.js:12` 的寫法）。
- 縮排：`lib/`、`scripts/`、`assets/`、`tests/fixtures/` 為 4 格；`tests/brief.test.js` 為 2 格，照所在檔案。
- commit 訊息第一行必須符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- `BRIEF_MAX` 是 9500、`REFERENCE_ROOT` 是 59（`lib/render.js:840`、`lib/render.js:776`）；brief 一律用 `sizeAtReference` 量，不用 `text.length`。
- `.fankeel/.gitignore` 是已追蹤檔（`git ls-files .fankeel` 9 檔之一）；新增忽略項一律走 `registry.ensureIgnored`，它只補缺的行、保留手寫行（`lib/registry.js:240`）。
- 工作樹裡 `docs/README.md` 有別人未提交的列：任何 task 都不得修改或 stage 它。未追蹤的 `scripts/quota.js`、`tests/station-live-head.test.js`、`tests/station-live-maybe.test.js`、`tests/station-waiting.test.js` 不屬本任務，不碰。
- 語言：`docs/90-agent/` 下的文字用繁體中文；程式碼、程式註解與測試名稱用英文，照既有檔案（`.fankeel/map.md` 的 filing：reports 在 `docs/90-agent/reports`、reference 在 `docs/90-agent/reference`）。
- TODO 條目的關閉與版本號都在 land 做（`skills/fankeel-land/SKILL.md:156` 的 `todo.js done`）；task 不改 `docs/90-agent/todo/`，也不動版本號。

## Risks

- `lib/taskcard.js` 的 `mergeOf` 用 `git log -1 --grep=Fankeel-Task:` 找 merge；Task 2 之後一般 commit 也帶這個 trailer，merge 會被較新的一般 commit 蓋過 — Task 3 — 加 `--merges` 並寫一條「一般 commit 較新」的測試，先看它紅。
- 舊 merge 的 trailer 是 session id，新 merge 是 `task-<started>`；只查新值會讓歷史卡片找不到 merge — Task 3 — `mergeOf` 兩個值都查，既有 `tests/taskcard.test.js` 的 session-id merge 測試要繼續綠。
- `commit.js` 在測試裡也可能吃到真實 session 的 `CLAUDE_CODE_SESSION_ID` — Task 2 — trailer 只在該 id 於目標 repo 的 registry 有 active 條目時才寫，臨時 repo 沒有條目，既有 commit 測試不受影響；新測試自己設環境變數。
- 把 `TASK_FLOOR` 從 400 降到 300：實測 build brain 在參考根下仍有 9510（700 與 1483 字的任務）與 9538（5000 字加六則回答），都是砍到底還超過，所以只改測試不夠 — Task 4 — 改完後重量，並改 `tests/brief-task-cut.test.js` 釘的 400。
- `.fankeel/cards/` 裡的 `.json.<pid>.tmp`：讀 `lib/taskcard.js` 的 `persist`，`renameSync` 丟例外時被 catch 吞掉、暫存檔沒清（Windows 上目標被別的 handle 開著時常見）。條目說有成因再另開，本計畫不修 — Task 1 — 只把 `cards/` 整個忽略，殘檔不再出現在 `git status`。
- test-21 條目另提「展開後題幹第二行被捲動區蓋住」：是畫面問題，不在完成條件內 — Task 5 — 不在此處理，留給 verify 的 render reviewer 看 `m-ask-sheet`。
- 2.1.319 的 statusline 只在互動 TUI 觸發，`claude -p` 量不到（`docs/90-agent/reports/2026-11-08-hook-usage-payload.md` 的判定節）— Task 6 — 所以是 `user` task，且放最後。

## Task 1: `cards/` 由寫卡片的人宣告忽略

Closes `docs/90-agent/todo/station-82.md`：`git status` 不再列 `.fankeel/cards/`，`git check-ignore .fankeel/cards/x.json` 回 0。

**Files:**
- Modify: `lib/taskcard.js` — `persist` 寫檔前呼叫 `registry.ensureIgnored`
- Modify: `.fankeel/.gitignore` — 加 `cards/`
- Read: `lib/registry.js` — `ensureIgnored`
- Read: `tests/taskcard.test.js` — 建 entry 的寫法
- Test: `tests/taskcard-ignore.test.js`

**Interfaces:**
- Consumes: `registry.ensureIgnored(root, names)`
- Produces: none

**Dispatch:** implementer, sonnet

Steps:

1. Write the failing test. Create `tests/taskcard-ignore.test.js`:

```js
'use strict';
// station-82: the card's writer declares its directory ignored, as map.js and station.js do for theirs.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const taskcard = require('../lib/taskcard.js');
const tmp = require('./tmp.js');

const A = 'aaaaaaaa-1111-4111-8111-111111111111';
const AT = '2026-11-06T12:00:00.000Z';

test('persist adds cards/ to .fankeel/.gitignore and keeps a line added by hand', () => {
    const root = tmp('fankeel-card-ignore-');
    registry.ensureLayout(root);
    const ignore = path.join(root, '.fankeel', '.gitignore');
    fs.appendFileSync(ignore, 'mine/\n');
    registry.writeSession(root, A, { task: 't', stage: 'land', route: ['land'], active: false, claims: [], started: AT, updated: AT, record: { at: AT, file: 'r.md', anchor: 'a', fields: {} } });
    assert.equal(taskcard.persist(root, A, () => ''), true);
    const lines = fs.readFileSync(ignore, 'utf8').split(/\r?\n/).filter(Boolean);
    assert.ok(lines.includes('cards/'), lines.join(','));
    assert.ok(lines.includes('mine/'), lines.join(','));
    assert.equal(lines.filter((l) => l === 'cards/').length, 1);
    assert.ok(fs.existsSync(path.join(root, '.fankeel', 'cards', A + '.json')));
});
```

2. Run it and watch it fail on the `cards/` assertion.

```
node --test tests/taskcard-ignore.test.js
```

3. In `lib/taskcard.js`, inside `persist`, replace the line `fs.mkdirSync(path.dirname(file), { recursive: true });` with:

```js
        registry.ensureIgnored(root, ['cards/']);
        fs.mkdirSync(path.dirname(file), { recursive: true });
```

4. Add one line `cards/` at the end of `.fankeel/.gitignore`.

5. Run the test and the existing card tests; both pass. Then check the done-condition.

```
node --test tests/taskcard-ignore.test.js tests/taskcard.test.js
git check-ignore .fankeel/cards/x.json
git status --short .fankeel/cards/
```

`git check-ignore` prints the path and exits 0; `git status --short` prints nothing.

6. Commit `lib/taskcard.js`, `.fankeel/.gitignore`, `tests/taskcard-ignore.test.js` as `fix: ignore the station's cards directory`.

## Task 2: commit.js 在有 active 條目時帶 trailer

Closes the first half of `docs/90-agent/todo/commit-6.md`（commit 帶 trailer，且測試在修之前是紅的）。一般 commit 的 session 由環境變數判定，與 `scripts/task.js:288` 同一個 `envSession`。

**Files:**
- Modify: `scripts/commit.js` — 新增並匯出 `taskTrailers`、`withTrailers`；在 `main` 裡接到訊息尾端
- Read: `lib/live.js` — `envSession`
- Read: `lib/registry.js` — `readSession`
- Read: `tests/commit-format.test.js` — repo 與 commit file 的建法
- Test: `tests/commit-trailer.test.js`

**Interfaces:**
- Consumes: `envSession(configDir, env) → string | null`；`registry.readSession(root, id) → object | null`
- Produces: `taskTrailers(data, sessionId) → string`，回傳 `'Fankeel-Task: task-<YYYYMMDDTHHMMSS>\nFankeel-Session: <sessionId>'`，`data.started` 無法解析時只回 `'Fankeel-Session: <sessionId>'`；從 `scripts/commit.js` 匯出

**Dispatch:** implementer, sonnet

Steps:

1. Write the failing test. Create `tests/commit-trailer.test.js`:

```js
'use strict';
// commit-6: with an active registry entry for this session, a commit names its task.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const commit = require('../scripts/commit.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const ID = 'aaaaaaaa-1111-4111-8111-111111111111';
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-commit-trailer-cfg-');
process.env.CLAUDE_CODE_SESSION_ID = ID;
process.env.CLAUDE_PID = String(process.pid);

const STARTED = '2026-11-09T01:02:03.000Z';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

function repo(active) {
    const dir = tmp('fankeel-commit-trailer-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    git(dir, 'add', 'a.txt');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
    if (active !== undefined) {
        registry.ensureLayout(dir);
        registry.writeSession(dir, ID, { task: 't', stage: 'build', route: ['build'], active, claims: [], started: STARTED, updated: STARTED });
    }
    return dir;
}

function request(body) {
    const file = path.join(tmp('fankeel-commit-trailer-req-'), 'build-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

const body = (dir) => git(dir, 'log', '-1', '--format=%B');

test('an active entry adds Fankeel-Task and Fankeel-Session', () => {
    const dir = repo(true);
    assert.equal(commit.main([request('a.txt\n\nfix: change a\n')], dir).code, undefined);
    const text = body(dir);
    assert.match(text, /^fix: change a\n\nFankeel-Task: task-20261109T010203\nFankeel-Session: aaaaaaaa-1111-4111-8111-111111111111$/);
});

test('an entry that is not active adds nothing', () => {
    const dir = repo(false);
    commit.main([request('a.txt\n\nfix: change a\n')], dir);
    assert.doesNotMatch(body(dir), /Fankeel-/);
});

test('no entry for this session adds nothing', () => {
    const dir = repo(undefined);
    commit.main([request('a.txt\n\nfix: change a\n')], dir);
    assert.doesNotMatch(body(dir), /Fankeel-/);
});

test('a message already ending in trailers keeps one trailer block', () => {
    const dir = repo(true);
    commit.main([request('a.txt\n\nfix: change a\n\nCo-Authored-By: A <a@example.invalid>\n')], dir);
    const parsed = execFileSync('git', ['interpret-trailers', '--parse'], { cwd: dir, encoding: 'utf8', input: body(dir) + '\n' }).trim();
    assert.equal(parsed, 'Co-Authored-By: A <a@example.invalid>\nFankeel-Task: task-20261109T010203\nFankeel-Session: ' + ID);
});

test('taskTrailers leaves the task line off when started does not parse', () => {
    assert.equal(commit.taskTrailers({ started: 'nope' }, ID), 'Fankeel-Session: ' + ID);
});
```

2. Run it and watch it fail: the first test's message has no trailer, and the last is `taskTrailers is not a function`.

```
node --test tests/commit-trailer.test.js
```

3. In `scripts/commit.js`, beside the other requires near the top, add:

```js
const registry = require('../lib/registry.js');
const { envSession } = require('../lib/live.js');
```

4. In `scripts/commit.js`, above `function main(argv, cwd) {`, add:

```js
// commit-6: `Fankeel-Task` is the key `.fankeel/build/task-*/` and a bundle are filed under, which
// survives an adopt (a new session id); the session that made the commit gets its own line.
function taskTrailers(data, sessionId) {
    const stamp = String((data && data.started) || '').replace(/[-:]/g, '').slice(0, 15);
    const lines = /^\d{8}T\d{6}$/.test(stamp) ? ['Fankeel-Task: task-' + stamp] : [];
    return lines.concat('Fankeel-Session: ' + sessionId).join('\n');
}

// A message that already ends in a trailer block is extended rather than given a second one.
function withTrailers(message, trailers) {
    const last = message.split(/\r?\n\r?\n/).pop();
    const inBlock = message.includes('\n\n') && last.split(/\r?\n/).every((l) => /^[A-Za-z0-9-]+: \S/.test(l));
    return message + (inBlock ? '\n' : '\n\n') + trailers;
}
```

5. In `scripts/commit.js`, in `main`, immediately after the line `const oneLine = (text) => text.trim().replace(/\s+/g, ' ').slice(0, 300);`, add:

```js
    // On the parsed blocks, so a `worktree <path>` block's cherry-pick carries them too.
    const sessionId = envSession(profile.configDirOf(), process.env);
    const entry = sessionId ? registry.readSession(home, sessionId) : null;
    if (entry && entry.active === true) {
        const trailers = taskTrailers(entry, sessionId);
        for (const b of parsed.blocks) b.message = withTrailers(b.message, trailers);
    }
```

6. In `scripts/commit.js`, in the `module.exports` line, add `taskTrailers` and `withTrailers` to the object.

7. Run it and the existing commit tests; all pass.

```
node --test tests/commit-trailer.test.js tests/commit.test.js tests/commit-format.test.js tests/commit-worktree.test.js
```

8. Commit `scripts/commit.js`, `tests/commit-trailer.test.js` as `feat: commits name their task in a trailer`.

## Task 3: land 與任務卡改用 task-<started> 這個鍵

Closes the rest of `docs/90-agent/todo/commit-6.md`（`land.js` 與 `commit.js` 兩處統一，sessionId 另列）。

**Files:**
- Modify: `scripts/land.js` — trailer 改用 `taskTrailers`，檔頭註解改為三個 trailer
- Modify: `lib/taskcard.js` — `mergeOf` 同時查新舊鍵，只看 merge commit
- Modify: `skills/fankeel-land/SKILL.md` — 那行 trailer 說明
- Read: `scripts/commit.js` — `taskTrailers`
- Test: `tests/land.test.js`
- Test: `tests/taskcard.test.js`

**Interfaces:**
- Consumes: `taskTrailers(data, sessionId) → string`（Task 2，從 `scripts/commit.js` 匯出）
- Produces: none

**Dispatch:** implementer, sonnet

Steps:

1. Write the failing tests. In `tests/land.test.js`, change the test title at line 49 from `two trailers` to `three trailers`, and replace `assert.equal(trailers, 'Fankeel-Task: ' + A + '\nFankeel-Class: bounded');` with:

```js
    assert.match(trailers, new RegExp('^Fankeel-Task: task-\\d{8}T\\d{6}\\nFankeel-Session: ' + A + '\\nFankeel-Class: bounded$'));
```

In `tests/taskcard.test.js`, after the test named `cardOf: route, walked stages, last gate, stopped, record, merge, suite, judgements, leftovers`, add:

```js
// commit-6: the merge carries task-<started>; ordinary commits carry the same trailer and are not merges.
test('cardOf finds the merge by task-<started>, past a newer ordinary commit carrying the same trailer', () => {
    const root = seed();
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    git('checkout', '-q', '-b', 'fk/later');
    fs.writeFileSync(path.join(root, 'c.txt'), 'x\ny\nz\n');
    git('add', 'c.txt');
    git('commit', '-q', '-m', 'more work');
    git('checkout', '-q', 'main');
    git('merge', '--no-ff', '-q', '-m', 'merge: 任務卡', '-m', 'Fankeel-Task: task-20261106T100000', 'fk/later');
    git('commit', '-q', '--allow-empty', '-m', 'docs: note', '-m', 'Fankeel-Task: task-20261106T100000');
    assert.match(taskcard.cardOf(root, A).merge.stat, /1 file changed, 3 insertions/);
});
```

2. Run both and watch them fail: the land test on its trailers, the card test on `2 insertions`.

```
node --test tests/land.test.js tests/taskcard.test.js
```

3. In `scripts/land.js`, change the require `const { formatMiss } = require('./commit.js');` to `const { formatMiss, taskTrailers } = require('./commit.js');`, then replace `const trailers = 'Fankeel-Task: ' + sessionId + '\nFankeel-Class: ' + cls;` with:

```js
    const trailers = taskTrailers(at.data, sessionId) + '\nFankeel-Class: ' + cls;
```

In the same file's header comment, change `two trailers, `Fankeel-Task` and `Fankeel-Class`.` to `three trailers, `Fankeel-Task`, `Fankeel-Session` and `Fankeel-Class`.`.

4. In `lib/taskcard.js`, replace the comment line beginning `// `lib/land.js` merges with` and the whole `mergeOf` function header and first line with:

```js
// `scripts/land.js` merges with `-m 'merge: <task>'` and a `Fankeel-Task: task-<started>` trailer; merges
// from before commit-6 carry the session id. Ordinary commits carry the trailer too, so only merges count.
function mergeOf(root, sessionId, data, run = git) {
    const stamp = String((data && data.started) || '').replace(/[-:]/g, '').slice(0, 15);
    const keys = (stamp ? ['--grep=Fankeel-Task: task-' + stamp] : []).concat('--grep=Fankeel-Task: ' + sessionId);
    const sha = (run(root, ['log', '-1', '--merges', '--format=%H', '--fixed-strings'].concat(keys)) || '').trim();
```

Then, in `lib/taskcard.js` `cardOf`, change `merge: mergeOf(root, sessionId, run),` to `merge: mergeOf(root, sessionId, d, run),`.

5. In `skills/fankeel-land/SKILL.md`, in the paragraph on `land.js merge`, change `` `merge: <task>` and two trailers, `Fankeel-Task` and `Fankeel-Class`, and no `` to `` `merge: <task>` and three trailers, `Fankeel-Session`, `Fankeel-Task` and `Fankeel-Class`, and no ``. The order keeps the phrase `tests/worktree-docs.test.js` matches.

6. Run them; all pass.

```
node --test tests/land.test.js tests/taskcard.test.js tests/worktree-docs.test.js
```

7. Commit `scripts/land.js`, `lib/taskcard.js`, `skills/fankeel-land/SKILL.md`, `tests/land.test.js`, `tests/taskcard.test.js` as `feat: land keys its merge on the task, not the session`.

## Task 4: brief 測試一律量參考根，fit 壓進上限

Closes `docs/90-agent/todo/brief-10.md`：`tests/brief.test.js` 在主目錄與較長路徑的副本都全綠。

**Files:**
- Modify: `lib/render.js:855-858` — `TASK_FLOOR` 從 400 降到 300
- Read: `lib/render.js:776-782` — `sizeAtReference`
- Test: `tests/brief.test.js`
- Test: `tests/brief-task-cut.test.js`

**Interfaces:**
- Consumes: `sizeAtReference(text) → number`、`BRIEF_MAX`（`lib/render.js`）
- Produces: none

**Dispatch:** implementer, sonnet

Steps:

1. Make the assertions honest. Every line of `tests/brief.test.js` comparing a raw length against `BRIEF_MAX` (420, 766, 774, 786, 1093, 1113, 1128, 1144, 1168, 1206, 1216, 1229) gets `sizeAtReference`, in the message as well:

```
sed -i -E '/<= BRIEF_MAX/s/\b(text|design|plan|land)\.length\b/sizeAtReference(\1)/g' tests/brief.test.js
```

In `tests/brief-task-cut.test.js`, change the assertion that names the kept prefix to the new floor (line 44): `'x'.repeat(400)` becomes `'x'.repeat(300)`, and `the task keeps its first 400 characters` becomes `the task keeps its first 300 characters`.

2. Run them and watch them fail. In `tests/brief.test.js` exactly three tests fail (`the 2026-10-08 brief …`, `a build brain brief and a plan brain brief with a 1500-character task …`, `a brief over the cap at the floor …`), reading 9510, 9510 and 9538 at the reference root; `tests/brief-task-cut.test.js` fails on the 300 prefix only if the floor still reads 400.

```
node --test tests/brief.test.js tests/brief-task-cut.test.js
```

3. In `lib/render.js`, change `const TASK_FLOOR = 400;` to:

```js
const TASK_FLOOR = 300;
```

4. Run them; all pass.

```
node --test tests/brief.test.js tests/brief-task-cut.test.js
```

5. Check the done-condition on a long plugin root: copy the tracked files, with this task's edits, under a path of more than 70 characters and run the same file there. The pass count is the same as in step 4; the copy is outside the repository and deleted afterwards.

```
D="$(node -p "require('os').tmpdir()" | tr '\\' '/')/brief-long-root-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
mkdir -p "$D"
git ls-files -z lib scripts hooks agents skills assets tests package.json .claude-plugin | xargs -0 cp --parents -t "$D"
(cd "$D" && node --test tests/brief.test.js | grep -E '^. (pass|fail) ')
rm -rf "$D"
```

6. Commit `lib/render.js`, `tests/brief.test.js`, `tests/brief-task-cut.test.js` as `fix: brief caps are measured at the reference root everywhere`.

## Task 5: 手機細節按鈕的 click 測試

Closes `docs/90-agent/todo/test-21.md`：按一次說明展開、`aria-expanded` 變 true，再按一次收回，拿掉 click 分支時測試會紅。

**Files:**
- Modify: `tests/mobile-dom.js` — `getElementById` 回 `state.elements` 裡的元素
- Modify: `tests/fixtures/mobile-station.js` — lab 的 gate 選項加一條超過 60 字的說明
- Read: `assets/station/mobile.js:2227-2232` — `data-act="dt"` 的 click 分支，不修改
- Read: `tests/station-mobile-resize.test.js` — `boot`、`target` 與 `HOME` 的用法
- Test: `tests/station-mobile-gate-detail.test.js`

**Interfaces:**
- Consumes: `boot(hash, state)`、`target(attrs)`、`settle()`（`tests/mobile-dom.js`）
- Produces: `boot` 的 `state` 多一個可選欄位 `elements: { <id>: <element> }`，`document.getElementById` 會回它

**Dispatch:** implementer, sonnet

Steps:

1. In `tests/mobile-dom.js`, in `boot`, replace `getElementById: (id) => (id === 'app' ? app : null),` with:

```js
        getElementById: (id) => (id === 'app' ? app : (state.elements && state.elements[id]) || null),
```

2. Write the test. Create `tests/station-mobile-gate-detail.test.js`:

```js
'use strict';
// test-21: the 細節 button on the phone's gate card, as a tap drives it; and the fixture has an option long enough to show it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { boot, target, settle } = require('./mobile-dom.js');

const NOW = Date.now();
const HOME = { host: 'h', at: NOW, gates: [], tasks: [], done: [] };

test('a tap opens the option detail and says so; a second tap closes it', async () => {
    const rest = { hidden: true };
    const page = boot('#/', { home: HOME, one: {}, elements: { 'gc-d0-0': rest } });
    await settle();
    const el = target({ 'data-act': 'dt', 'data-dt': 'gc-d0-0', 'aria-expanded': 'false' });
    page.fire('click', { target: el });
    assert.equal(el.attrs['aria-expanded'], 'true');
    assert.equal(rest.hidden, false);
    page.fire('click', { target: el });
    assert.equal(el.attrs['aria-expanded'], 'false');
    assert.equal(rest.hidden, true);
});
// red when: the `what === 'dt'` branch of the click handler is removed, or stops writing aria-expanded or hidden.

test('the shooting fixture holds an option whose folded rest passes 60 characters', () => {
    const src = fs.readFileSync(path.join(__dirname, 'fixtures', 'mobile-station.js'), 'utf8');
    const longest = [...src.matchAll(/description: '([^']*)'/g)].map((m) => {
        const i = m[1].search(/[；。]/);
        return i < 0 ? 0 : Array.from(m[1].slice(i + 1).trim()).length;
    }).sort((a, b) => b - a)[0] || 0;
    assert.ok(longest > 60, 'longest folded rest is ' + longest);
});
```

3. Run it and watch the fixture test fail with `longest folded rest is 0`; the click test passes against the existing branch.

```
node --test tests/station-mobile-gate-detail.test.js
```

4. In `tests/fixtures/mobile-station.js`, in `labBody`, change `{ label: 'Common Voice 19' }` to:

```js
{ label: 'Common Voice 19', description: '用公開語料，不必自己錄音。Common Voice 19 的 zh-TW 有現成的講者資料與授權說明，評估結果可以和其他論文直接比較；缺點是口音和錄音環境跟實際使用者差得比較遠，模型在真實場景的表現可能被高估，所以看到好數字也要保留一點懷疑。' }
```

5. Run it; both pass. Do not edit `assets/station/mobile.js`: the done-condition's "red when the click branch is removed" is a mutation, and the verify stage runs it on the `if (what === 'dt') {` branch with this same test file.

```
node --test tests/station-mobile-gate-detail.test.js
node --test tests/station-mobile-resize.test.js
```

6. Commit `tests/mobile-dom.js`, `tests/fixtures/mobile-station.js`, `tests/station-mobile-gate-detail.test.js` as `test: the phone's detail button is exercised by a tap`.

## Task 6: 量 statusline 的 current_usage 是快照還是累計

Closes `docs/90-agent/todo/station-81.md`（文件半邊已寫在 `docs/90-agent/reference/station.md`，只剩 payload 實測）。`claude -p` 不跑 statusline，所以要使用者開互動 session；Claude Code 使用者設定也只由使用者本人改。

**Files:**
- Modify: `docs/90-agent/reports/2026-11-08-hook-usage-payload.md` — 把 `statusline 待量：見下一節。` 換成一節實測結果
- Modify: `docs/90-agent/reference/sources.md` — `HOOK-USAGE-PAYLOAD-261108` 那一列的結論，移除「沒有量到」
- Read: `lib/hookusage.js` — `fromPayload` 第三種形狀

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** user — statusline 只在互動 TUI 觸發，要在使用者的設定檔加 `statusLine` 並開一個互動 session 打兩輪，沒有 subagent 能做。

Steps:

1. Session 建立 dump 腳本（寫在 OS 暫存目錄，不進 repo），把路徑唸給使用者：

```sh
D="$(node -p "require('os').tmpdir()" | tr '\\' '/')/fankeel-statusline-probe"
mkdir -p "$D"
cat > "$D/dump.js" <<'EOF'
let s = '';
process.stdin.on('data', (c) => { s += c; });
process.stdin.on('end', () => { require('fs').appendFileSync(__dirname + '/rows.jsonl', s.trim() + '\n'); process.stdout.write('probe'); });
EOF
echo "$D/dump.js"
```

2. 使用者在自己的 Claude Code 使用者設定檔加下面這段（本人動手，路徑用第 1 步印出的）：

```text
"statusLine": { "type": "command", "command": "node <第 1 步印出的 dump.js 路徑>" }
```

3. 使用者開一般終端機，在一個空目錄跑 `env -u CLAUDE_CODE_CHILD_SESSION claude`（這個環境變數會讓 session 沒有 transcript），打兩輪：第一輪 `請寫一段三百字的短文`，等回完；第二輪 `只回 OK`，等回完；退出。接著把 `statusLine` 從設定檔移除。

4. Session 讀結果（每輪取最後一列）：

```sh
D="$(node -p "require('os').tmpdir()" | tr '\\' '/')/fankeel-statusline-probe"
node -e "for (const l of require('fs').readFileSync('$D/rows.jsonl','utf8').split('\n').filter(Boolean)) { const c = JSON.parse(l).context_window || {}; console.log(JSON.stringify({ total_in: c.total_input_tokens, total_out: c.total_output_tokens, current: c.current_usage })); }"
```

判定：第二輪結束後的 `current_usage.output_tokens` 遠小於第一輪的值（個位到兩位數對上數百）即為快照；大於等於第一輪的值即為累計。沒有 `context_window` 或 `current_usage` 為 null，就記「此欄不存在」，不算快照。

5. 把 `docs/90-agent/reports/2026-11-08-hook-usage-payload.md` 的 `statusline 待量：見下一節。` 那行換成 `## statusline payload（互動，2.1.319）` 一節：方法一句、兩列數字、判定，並寫明對 `fromPayload` 第三種形狀的結論（快照：一輪用量取一次，現狀正確；累計：另開 TODO，因為會重複加總）。`docs/90-agent/reference/sources.md` 的 `HOOK-USAGE-PAYLOAD-261108` 列，把結尾 `` `context_window.current_usage` 是快照還是累計要從 statusline payload 量，這份沒有量到。`` 換成實測結論。

6. 跑 `node scripts/docs-check.js`，再 commit 這兩個檔，訊息 `docs: statusline usage is measured on 2.1.319`。

## Coverage

| promise | task |
|---|---|
| station-82 — 查 `.fankeel/.gitignore` 沒有 `cards/` | Task 1 |
| commit-6 — `scripts/land.js:62` 只在 merge 寫 `Fankeel-Task:` | Task 2, Task 3 |
| brief-10 — `tests/brief.test.js:420` 仍以 `text.length` 比 `BRIEF_MAX` | Task 4 |
| station-81 — `docs/90-agent/reference/station.md:1525-1527` 已寫 `GET /station/page/…` | Task 6 |
| test-21 — 讀條目：`mobile.js` 細節按鈕仍無 click 測試 | Task 5 |
| verify-7 — 讀條目與 `skills/fankeel-verify/SKILL.md:292-293` | struck — 需要設計決定：`isolation: "worktree"` 用在所有專案的 mutator 時，node_modules、基底 sha 與無 commit 的 worktree 誰清都還沒定 |
| record-4 — 搬移手冊只是文件 | struck — 手冊三種去向之一是 `migrate.js pack`，該腳本不存在；判決也否定手動複製這些狀態 |
