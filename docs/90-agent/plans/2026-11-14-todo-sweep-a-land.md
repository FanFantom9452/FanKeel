---
status: design-intent
last_verified: 2026-11-14
---

# land 步驟紀錄與 land 鎖 Implementation Plan

**Goal:** land 中斷後重跑不會重複副作用（版號只升一次、record 只一節、合併不重做），兩個 session 不會同時 land 進同一個主 checkout。
**Architecture:** 新的 `lib/landlog.js` 管一份 `.fankeel/build/task-<started>/land-log.jsonl`（每步 begin/done 各一行）和 `.fankeel/land.lock`（以 session 判活，不以 pid）。`land.js merge` 建立紀錄並取鎖；`version.js`、`record.js write`、`fileClosing` 只在紀錄已存在時記錄、done 後拒絕或跳過重做；`version` done 時放鎖。`land.js resume` 只讀紀錄，印每步狀態與下一步指令。
**Tech Stack:** Node >=22.13，只用 `node:` 內建模組；測試是 `node:test`。
**Spec:** [2026-11-14-land-log-design.md](2026-11-14-land-log-design.md)
**Planned at:** 3278b4d35

索引：[2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)，本檔是 A 組。§1 裡改 skills/fankeel-land/SKILL.md 失敗段的那一半是 E 組的，這裡只產出它要叫的 `land.js resume`。

## Global Constraints

- `package.json:7-9`：`"engines": { "node": ">=22.13" }`；`package.json` 沒有 `dependencies`，不得新增，只用 `node:` 內建模組。
- 每個 JS 檔開頭 `'use strict';`，四格縮排、單引號，照 `scripts/land.js` 現有寫法。
- `.fankeel/map.md`：`lib/` 是「the logic, as functions tested directly; nothing here reaches into scripts/ or hooks/」——`lib/landlog.js` 不得 require `scripts/` 下任何檔；`scripts/` 是 lib 的薄包裝。
- 測試用 `node:test` 與 `node:assert/strict`，暫存目錄用 `tests/tmp.js`（`tmp('<prefix>')`）。會跑 git 或子行程的測試名稱結尾加 ` @slow`（`tests/land.test.js:49` 的寫法），`npm run test:fast` 用 `--test-skip-pattern=@slow` 略過它們（`package.json:12`）。
- implementer 只跑自己的測試檔：`node --test tests/landlog.test.js` 或 `node --test tests/land.test.js`，不跑整套。
- `scripts/land.js:10-11`：land 不打 tag、不 push、不對 HEAD 沒有的 commit 用 `-D`。本組不改這條。
- 指令印出的訊息用英文（照 `land.js`、`version.js` 現行）；寫給使用者看的紀錄內容才用中文。
- commit 主旨 `feat: ...` / `test: ...` / `docs: ...`；版號由 parent 在 land 時升，不在任何 task 裡跑 `version.js`。
- `tests/record.test.js:91`（第二次 write 附加「更正」一節）必須保持綠：沒有 land-log 的 task，`record.js write` 行為完全不變。

## Risks

- `lib/suitelock.js:155` 的 `acquire` 寫鎖時用 `process.pid` 蓋掉 owner 的 pid，`stale()`（:54）以 pid 判死；`land.js` 一結束 pid 就死，下一個 acquire 會把鎖當過期搶走 — Task 1 — `takeLock` 先自己讀鎖、以 session 判活，只有在檔案已移除（沒人持有或持有者已結束）後才呼叫 `acquire`；同 session 重跑不再呼叫 `acquire`。
- 崩潰的 session 在 registry 仍是 `active: true`，鎖永遠不放 — Task 1 — `holding()` 另以 `MAX_AGE_MS`（suitelock 的一小時）判過期。
- `record.js write` 在現行 land 順序裡（fankeel-land SKILL §2.0）比 `land.js merge` 早跑，那時還沒有 land-log，所以不會被記錄；重跑 `resume` 若只看紀錄會叫人再 write 一次 — Task 2 — `resume` 在紀錄沒有 `record` 而 registry entry 有 `record.anchor` 時，把 record 視為 done。
- `registry.ensureIgnored` 第一次取鎖時會在 `.fankeel/.gitignore` 加一行 `land.lock`，主 checkout 多一個未提交的修改 — Task 1 — 這是 `record.js` 對 `bundles/` 已有的做法；`land.js merge` 只檢查 worktree 的 status，不受影響。本 repo 的 `.fankeel/.gitignore` 不在本組 owns 裡，parent 在 land 時一併提交。
- `version.js` 在 land 流程裡沒帶 `--session`（SKILL step 2a 是 E 組的頁，E 只改失敗段）— Task 3 — `version.js` 沒有 `--session` 時改用 `.fankeel/land.lock` 的持有者 session；鎖已放掉時就沒有紀錄可查，照現行行為。
- `tests/land.test.js` 的 repo 用 `git init -q`，預設分支可能是 `master` — Task 2 — `landTarget()` 在沒有 `main` 而有 `master` 時取 `master`；測試以 `/(main|master)/` 比對。
- `record.fileClosing` 在 e2e 測試的暫存 repo 裡可能因 `taskcard.cardInputs` 缺東西而回 `record: card not written — ...` — Task 3 — 先印出它回的行；若是這行，測試改為只驗 `card` 沒有 done，並在 return 裡說明，不改 `lib/taskcard.js`（不在 owns）。

## Task 1: lib/landlog.js — 步驟紀錄與 land 鎖

**Files:**
- Modify: `lib/landlog.js` — 新檔：`fileFor`、`begin`、`done`、`state`、`STEPS`、`lockPath`、`readLock`、`takeLock`、`dropLock`
- Read: `lib/suitelock.js` — `acquire`（:147）與 `MAX_AGE_MS`（:18）
- Read: `lib/handoff.js` — `dirFor(root, data)`（:44），task 目錄 `.fankeel/build/task-<started>`
- Read: `lib/registry.js` — `readSession`（:209）、`ensureIgnored`（:300）、`writeSession`、`ensureLayout`
- Test: `tests/landlog.test.js`

**Interfaces:**
- Consumes: `acquire({ file, owner, pollMs })` from `lib/suitelock.js`；`dirFor(root, data) → string|null` from `lib/handoff.js`；`registry.readSession(root, id) → object|null`、`registry.ensureIgnored(root, names)`
- Produces:
  - `STEPS: ['merge', 'version', 'record', 'card']`
  - `fileFor(root, data) → string|null` — `<dirFor>/land-log.jsonl`
  - `begin(file, step, data) → boolean`、`done(file, step, data) → boolean` — `file` 為 null 時不寫、回 false
  - `state(file) → { [step]: { phase: 'begin'|'done', data: object } }` — 檔案不存在或 null 為 `{}`
  - `lockPath(root) → string` — `<root>/.fankeel/land.lock`
  - `readLock(root) → { session, pid, at } | null`
  - `takeLock(root, sessionId) → { ok: true } | { ok: false, holder: { session, task, stage } }`
  - `dropLock(root, sessionId) → boolean`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/landlog.test.js`, create the file with:

```js
'use strict';

// docs/90-agent/plans/2026-11-14-land-log-design.md §1-2.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const landlog = require('../lib/landlog.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';

test('begin and done append one line each; state keeps the done and its data', () => {
    const file = path.join(tmp('fankeel-landlog-'), 'task-x', 'land-log.jsonl');
    assert.equal(landlog.begin(file, 'merge', { base: 'b1' }), true);
    landlog.done(file, 'merge', { base: 'b1', sha: 's1' });
    landlog.begin(file, 'version', { from: '0.1.0', to: '0.2.0' });
    const lines = fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.deepEqual(lines.map((l) => l.step + ' ' + l.phase), ['merge begin', 'merge done', 'version begin']);
    assert.ok(lines.every((l) => Number.isFinite(Date.parse(l.at))));
    assert.deepEqual(landlog.state(file), {
        merge: { phase: 'done', data: { base: 'b1', sha: 's1' } },
        version: { phase: 'begin', data: { from: '0.1.0', to: '0.2.0' } },
    });
});

test('a torn last line is skipped, and a missing file has no steps', () => {
    const file = path.join(tmp('fankeel-landlog-'), 'land-log.jsonl');
    assert.deepEqual(landlog.state(file), {});
    landlog.done(file, 'record', { anchor: 'r-1' });
    fs.appendFileSync(file, '{"step":"card","pha');
    assert.deepEqual(landlog.state(file), { record: { phase: 'done', data: { anchor: 'r-1' } } });
});

test('a null file is a task with no directory: nothing written, no steps', () => {
    assert.equal(landlog.begin(null, 'merge', {}), false);
    assert.equal(landlog.done(null, 'merge', {}), false);
    assert.deepEqual(landlog.state(null), {});
    assert.equal(landlog.fileFor('/x', { started: 'not a date' }), null);
});

test('the land lock: taken when free, kept by its holder, refused to another while the holder lives', () => {
    const root = tmp('fankeel-landlock-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'ship it', stage: 'land', active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.equal(landlog.readLock(root).session, A);
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.deepEqual(landlog.takeLock(root, B), { ok: false, holder: { session: A, task: 'ship it', stage: 'land' } });
    assert.match(fs.readFileSync(path.join(root, '.fankeel', '.gitignore'), 'utf8'), /^land\.lock$/m);
});

test('an ended holder, or one older than an hour, is taken over; only the holder drops it', () => {
    const root = tmp('fankeel-landlock-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'ship it', stage: 'land', active: false, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.deepEqual(landlog.takeLock(root, B), { ok: true });
    assert.equal(landlog.readLock(root).session, B);
    registry.writeSession(root, B, { task: 'other', stage: 'land', active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.writeFileSync(landlog.lockPath(root), JSON.stringify({ session: B, pid: 1, at: new Date(Date.now() - 2 * 3600e3).toISOString() }) + '\n');
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.equal(landlog.dropLock(root, B), false);
    assert.equal(landlog.dropLock(root, A), true);
    assert.equal(landlog.readLock(root), null);
});
```

2. Run `node --test tests/landlog.test.js` and watch it fail with `Cannot find module '../lib/landlog.js'`.

3. Write the implementation. In `lib/landlog.js`, create the file with:

```js
'use strict';

// docs/90-agent/plans/2026-11-14-land-log-design.md §1-2. One line before and
// one after each land step that repeats a side effect when run twice, in
// .fankeel/build/task-<started>/land-log.jsonl, and .fankeel/land.lock, which
// keeps two sessions from landing into one main checkout at once. The lock is
// judged by its session, not its pid: land.js exits the moment merge is done,
// and the lock has to outlive it until version.js releases it.

const fs = require('node:fs');
const path = require('node:path');
const registry = require('./registry.js');
const { dirFor } = require('./handoff.js');
const { acquire, MAX_AGE_MS } = require('./suitelock.js');

const STEPS = ['merge', 'version', 'record', 'card'];

function fileFor(root, data) {
    const dir = dirFor(root, data);
    return dir ? dir + '/land-log.jsonl' : null;
}

function append(file, step, phase, data) {
    if (!file) return false;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, JSON.stringify({ step, phase, at: new Date().toISOString(), data: data || {} }) + '\n');
    return true;
}

const begin = (file, step, data) => append(file, step, 'begin', data);
const done = (file, step, data) => append(file, step, 'done', data);

// The lines in order. A line that does not parse is a write cut short, which
// only the last line can be, and is skipped.
function entries(file) {
    if (!file) return [];
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return []; }
    const out = [];
    for (const line of text.split(/\r?\n/)) {
        if (!line.trim()) continue;
        let row;
        try { row = JSON.parse(line); } catch (e) { continue; }
        if (row && STEPS.includes(row.step) && (row.phase === 'begin' || row.phase === 'done')) out.push(row);
    }
    return out;
}

// { [step]: { phase, data } }: the first done stands; otherwise the latest line.
function state(file) {
    const out = {};
    for (const row of entries(file)) {
        if (out[row.step] && out[row.step].phase === 'done') continue;
        out[row.step] = { phase: row.phase, data: row.data && typeof row.data === 'object' ? row.data : {} };
    }
    return out;
}

const lockPath = (root) => path.join(root, '.fankeel', 'land.lock');

function readLock(root) {
    try {
        const h = JSON.parse(fs.readFileSync(lockPath(root), 'utf8'));
        return h && typeof h === 'object' && !Array.isArray(h) ? h : null;
    } catch (e) {
        return null;
    }
}

// The holder while it still holds: its session has an entry that is not
// active:false, and the lock is younger than MAX_AGE_MS (a crashed session stays
// active:true). Null otherwise.
function holding(root, holder, now = Date.now()) {
    if (!holder || typeof holder.session !== 'string') return null;
    const data = registry.readSession(root, holder.session);
    if (!data || data.active === false) return null;
    const at = Date.parse(holder.at);
    if (!Number.isFinite(at) || now - at > MAX_AGE_MS) return null;
    return { session: holder.session, task: data.task || '', stage: data.stage || '' };
}

function takeLock(root, sessionId) {
    const file = lockPath(root);
    const holder = readLock(root);
    if (holder && holder.session === sessionId) return { ok: true };
    const live = holding(root, holder);
    if (live) return { ok: false, holder: live };
    try { fs.unlinkSync(file); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    registry.ensureIgnored(root, ['land.lock']);
    acquire({ file, owner: { session: sessionId }, pollMs: 200 });
    return { ok: true };
}

function dropLock(root, sessionId) {
    const holder = readLock(root);
    if (!holder || holder.session !== sessionId) return false;
    try { fs.unlinkSync(lockPath(root)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    return true;
}

module.exports = { STEPS, fileFor, begin, done, state, lockPath, readLock, takeLock, dropLock };
```

4. Run `node --test tests/landlog.test.js` and watch all five pass.

5. Commit `feat: land-log and land lock in lib/landlog.js`.

## Task 2: land.js merge 記錄、取鎖、檢查分支，加 resume

**Files:**
- Modify: `scripts/land.js` — `merge()` 讀寫 land-log、檢查主 checkout 分支、取鎖；新增 `landTarget()`、`resume()`；`main()` 收 `resume`
- Read: `lib/registry.js` — `readSession`、`writeSession`
- Test: `tests/land.test.js`

**Interfaces:**
- Consumes: Task 1 的 `landlog.fileFor(root, data)`、`landlog.state(file)`、`landlog.begin/done(file, step, data)`、`landlog.takeLock(root, sessionId) → { ok, holder? }`、`landlog.STEPS`、`landlog.readLock(root)`
- Produces:
  - `node <plugin>/scripts/land.js resume --session <id>`：exit 0，不執行任何步驟；每步一行 `<step> <done|begun|pending>[ <data>]`，順序 `merge`、`version`、`record`、`card`，data 是 merge 的 sha、version 的 `<from> -> <to>`、record 的 anchor；最後一行 `next: <該跑的指令>`，四步都 done 時 `next: none`；task 沒有 land-log 時只印一行 `no land-log for task-<started>`（索引 `## 共用介面` 的那一列，原樣）
  - `land.js merge` 的新輸出：`already done: merge <sha>`（exit 0）；`land.js: the main checkout is on <branch>, not <target> — nothing merged`（exit 1）；`land.js: land is locked by <id8> (<task>, stage <stage>) — not waiting`（exit 1）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/land.test.js`, after `const clean = ...` (line 47), add:

```js
const landlog = require('../lib/landlog.js');
const registry = require('../lib/registry.js');
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const resume = (dir) => land.main(['resume', '--session', A, '--root', dir]);
const logOf = (dir) => landlog.fileFor(dir, registry.readSession(dir, A));
```

and at the end of `tests/land.test.js`, add:

```js
// docs/90-agent/plans/2026-11-14-land-log-design.md §1-2.
test('merge logs begin and done with the sha, takes the land lock, and a rerun merges nothing @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    const base = git(dir, 'rev-parse', 'HEAD');
    assert.equal(merge(dir).code, 0);
    const head = git(dir, 'rev-parse', 'HEAD');
    assert.deepEqual(landlog.state(logOf(dir)).merge, { phase: 'done', data: { base, sha: head } });
    assert.equal(landlog.readLock(dir).session, A);
    assert.deepEqual(merge(dir), { text: 'already done: merge ' + head, code: 0 });
    assert.equal(git(dir, 'rev-parse', 'HEAD'), head);
});

test('a merge begun and not logged done, whose branch HEAD already has, is marked done and not merged again @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    const base = git(dir, 'rev-parse', 'HEAD');
    assert.equal(merge(dir).code, 0);
    const head = git(dir, 'rev-parse', 'HEAD');
    const file = logOf(dir);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').split('\n')[0] + '\n');
    assert.deepEqual(merge(dir), { text: base + '..' + head, code: 0 });
    assert.equal(git(dir, 'rev-parse', 'HEAD'), head);
    const dones = fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.phase === 'done');
    assert.equal(dones.length, 1);
});

test('another live session holding the land lock refuses the merge, naming its task and stage @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    registry.writeSession(dir, B, { task: 'other work', stage: 'land', active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.writeFileSync(landlog.lockPath(dir), JSON.stringify({ session: B, pid: 1, at: new Date().toISOString() }) + '\n');
    const before = git(dir, 'rev-parse', 'HEAD');
    assert.deepEqual(merge(dir), { text: 'land.js: land is locked by bbbbbbbb (other work, stage land) — not waiting', code: 1 });
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
});

test('a main checkout not on the land branch refuses the merge and names its branch @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    git(dir, 'checkout', '-q', '-b', 'side');
    const before = git(dir, 'rev-parse', 'HEAD');
    const res = merge(dir);
    assert.equal(res.code, 1);
    assert.match(res.text, /^land\.js: the main checkout is on side, not (main|master) — nothing merged$/);
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
    assert.equal(landlog.readLock(dir), null);
});

test('resume prints each step and the next command, runs nothing, and says when there is no land-log @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.match(resume(dir).text, /^no land-log for task-\d{8}T\d{6}$/);
    assert.equal(resume(dir).code, 0);
    assert.equal(merge(dir).code, 0);
    const head = git(dir, 'rev-parse', 'HEAD');
    const lines = resume(dir).text.split('\n');
    assert.deepEqual(lines.slice(0, 4), ['merge done ' + head, 'version pending', 'record pending', 'card pending']);
    assert.match(lines[4], /^next: node \S+\/version\.js <x\.y\.z> --session aaaaaaaa-1111-2222-3333-444444444444$/);
    assert.equal(lines.length, 5);
    const file = logOf(dir);
    landlog.begin(file, 'version', { from: '0.1.0', to: '0.2.0' });
    assert.equal(resume(dir).text.split('\n')[1], 'version begun 0.1.0 -> 0.2.0');
    assert.match(resume(dir).text, /\nnext: node \S+\/version\.js 0\.2\.0 --session /);
    landlog.done(file, 'version', { from: '0.1.0', to: '0.2.0' });
    landlog.done(file, 'record', { anchor: 'r-2026-11-14-aaaaaaaa' });
    landlog.done(file, 'card', { slug: 'task-x' });
    assert.deepEqual(resume(dir).text.split('\n'), ['merge done ' + head, 'version done 0.1.0 -> 0.2.0',
        'record done r-2026-11-14-aaaaaaaa', 'card done', 'next: none']);
    assert.equal(git(dir, 'rev-parse', 'HEAD'), head);
});

test('resume reads a record filed before the merge from the registry entry @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    registry.update(dir, A, (d) => { d.record = { anchor: 'r-2026-11-14-aaaaaaaa', file: 'docs/r.md' }; });
    assert.equal(merge(dir).code, 0);
    assert.equal(resume(dir).text.split('\n')[2], 'record done r-2026-11-14-aaaaaaaa');
});
```

2. Run `node --test tests/land.test.js` and watch the six new tests fail (the first on `already done`, resume on the usage line, code 2).

3. Write the implementation. In `scripts/land.js`, add `const fs = require('node:fs');` above `const path = require('node:path');` (line 16), and add `const landlog = require('../lib/landlog.js');` after `const { taskScratch } = require('../lib/handoff.js');` (line 27).

4. In `scripts/land.js`, after `locate()` (ends line 74), add:

```js
// The branch a land goes into: main, or master where the repository has no main.
// docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md:78, second half.
function landTarget(dir) {
    const has = (b) => run(dir, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + b]).status === 0;
    return !has('main') && has('master') ? 'master' : 'main';
}
```

5. In `scripts/land.js`, replace the whole `merge()` function (lines 76-100) with:

```js
function merge(root, sessionId) {
    const at = locate(root, sessionId);
    if (at.done) return at.done;
    if (!at.wt) return { text: 'no worktree — nothing to merge', code: 0 };
    // docs/90-agent/plans/2026-11-14-land-log-design.md §1: a merge logged done is not made twice.
    const log = landlog.fileFor(root, at.data);
    const was = landlog.state(log).merge;
    if (was && was.phase === 'done') return { text: 'already done: merge ' + (was.data.sha || ''), code: 0 };
    const on = run(at.main, ['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim();
    const target = landTarget(at.main);
    if (on !== target) return { text: 'land.js: the main checkout is on ' + (on || '(unknown)') + ', not ' + target + ' — nothing merged', code: 1 };
    // §2: one land at a time into this checkout; another live session's lock refuses, never waits.
    const lock = landlog.takeLock(root, sessionId);
    if (!lock.ok) {
        const h = lock.holder;
        return { text: 'land.js: land is locked by ' + h.session.slice(0, 8) + ' (' + (h.task || '?') + ', stage ' + (h.stage || '?') + ') — not waiting', code: 1 };
    }
    // Begun and never logged done: stopped mid-merge. HEAD holding the branch means the merge went in.
    if (was && was.phase === 'begin' && run(at.main, ['merge-base', '--is-ancestor', at.branch, 'HEAD']).status === 0) {
        const sha = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
        landlog.done(log, 'merge', { base: was.data.base || null, sha });
        return { text: (was.data.base || '') + '..' + sha, code: 0 };
    }
    const status = run(at.where, ['status', '--porcelain']);
    if (status.status !== 0) return { text: 'land.js: cannot read ' + at.wt.path + ': ' + oneLine(status.stderr), code: 1 };
    const left = status.stdout.split(/\r?\n/).filter(Boolean).map((l) => l.slice(3));
    if (left.length) return { text: 'land.js: uncommitted in ' + at.wt.path + ': ' + left.join(' '), code: 1 };
    const subject = 'merge: ' + at.data.task;
    const miss = formatMiss(profile.profileFor(root, at.data).values, subject);
    if (miss) return { text: 'land.js: ' + miss, code: 1 };
    const cls = at.data.class || classForRoute(at.data.route || []) || 'unknown';
    const trailers = taskTrailers(at.data, sessionId) + '\nFankeel-Class: ' + cls;
    const base = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
    landlog.begin(log, 'merge', { base });
    // One `-m` per paragraph: git merge reads no message from stdin.
    const made = run(at.main, ['merge', '--no-ff', '--no-edit', '-m', subject, '-m', trailers, at.branch]);
    if (made.status !== 0) {
        const unmerged = run(at.main, ['diff', '--name-only', '--diff-filter=U']);
        const clashed = unmerged.status === 0 ? unmerged.stdout.split(/\r?\n/).filter(Boolean) : [];
        run(at.main, ['merge', '--abort']);
        if (clashed.length) return { text: 'conflict ' + clashed.join(' '), code: 1 };
        return { text: 'land.js: git merge failed: ' + oneLine(made.stderr || made.stdout), code: 1 };
    }
    const sha = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
    landlog.done(log, 'merge', { base, sha });
    return { text: base + '..' + sha, code: 0 };
}
```

6. In `scripts/land.js`, after `clean()` (ends line 140), add:

```js
// docs/90-agent/plans/2026-11-14-land-log-design.md §1: where an interrupted land
// stands and what to run next. Reads only; runs nothing.
const SCRIPTS = __dirname.replace(/\\/g, '/');
const NEXT = {
    merge: (id) => 'node ' + SCRIPTS + '/land.js merge --session ' + id,
    version: (id, d) => 'node ' + SCRIPTS + '/version.js ' + (d && d.to ? d.to : '<x.y.z>') + ' --session ' + id,
    record: (id) => 'node ' + SCRIPTS + '/record.js write --session ' + id,
    card: (id) => 'node ' + SCRIPTS + '/task.js land <merge|pr|keep> --session ' + id,
};

function shown(step, d) {
    if (step === 'merge') return d.sha || '';
    if (step === 'version') return d.from && d.to ? d.from + ' -> ' + d.to : '';
    if (step === 'record') return d.anchor || '';
    return '';
}

function resume(root, sessionId) {
    const data = registry.readSession(root, sessionId);
    if (!data) return { text: 'land.js: no session ' + sessionId + ' under ' + root, code: 1 };
    const log = landlog.fileFor(root, data);
    if (!log || !fs.existsSync(log)) {
        const stamp = String(data.started || '').replace(/[-:]/g, '').slice(0, 15);
        return { text: 'no land-log for task-' + stamp, code: 0 };
    }
    const st = landlog.state(log);
    // fankeel-land §2.0 files the record before the merge opens this log; the registry entry carries it.
    if (!st.record && data.record && data.record.anchor) st.record = { phase: 'done', data: { anchor: data.record.anchor } };
    const lines = [];
    let next = null;
    for (const step of landlog.STEPS) {
        const s = st[step];
        const phase = !s ? 'pending' : s.phase === 'done' ? 'done' : 'begun';
        const extra = s ? shown(step, s.data || {}) : '';
        lines.push(step + ' ' + phase + (extra ? ' ' + extra : ''));
        if (!next && phase !== 'done') next = NEXT[step](sessionId, s && s.data);
    }
    lines.push('next: ' + (next || 'none'));
    return { text: lines.join('\n'), code: 0 };
}
```

7. In `scripts/land.js` `main()`, replace the verb check and the usage line (lines 146-148) with:

```js
    if ((verb !== 'merge' && verb !== 'clean' && verb !== 'resume') || typeof values.session !== 'string') {
        return { text: 'land.js: usage: land.js merge|clean|resume --session <id> [--root <dir>]', code: 2 };
    }
```

and in `scripts/land.js`, after `if (verb === 'merge') return merge(root, values.session);` add:

```js
    if (verb === 'resume') return resume(root, values.session);
```

8. Run `node --test tests/land.test.js` and watch every test pass, the nine old ones included.

9. Commit `feat: land.js merge logs and locks, land.js resume`.

## Task 3: version.js 與 record.js 讀紀錄，端到端中斷重跑，關 land-17

**Files:**
- Modify: `scripts/version.js` — `<next>` 時讀 land-log：done 而不同版拒絕，done 時記錄並放鎖；`--session` 不當版號
- Modify: `scripts/record.js` — `write` 在 record done 時印 `already done: record <anchor>`；有 land-log 時記 begin/done；`fileClosing` 記 `card`
- Modify: `docs/90-agent/todo/land-17.md` — 用 `todo.js done` 關閉
- Read: `lib/landlog.js` — Task 1 的介面
- Read: `lib/registry.js` — `readSession`
- Read: `tests/record.test.js` — `GOOD` 欄位寫法（:16-24），以及 :91 的更正測試必須保持綠
- Test: `tests/landlog.test.js`

**Interfaces:**
- Consumes: Task 1 的 `landlog.fileFor`、`state`、`begin`、`done`、`readLock`、`dropLock`；Task 2 的 `land.main(['merge', '--session', id, '--root', dir]) → { text, code }`
- Produces: `version.js <x.y.z> [--session <id>]`：land-log 的 version 已 done 而 `<x.y.z>` 不同時 exit 1，印 `fankeel version — the land-log has version done at <from> -> <to>; <x.y.z> not set.`；`record.js write` 在 record 已 done 時印 `already done: record <anchor>` 並 exit 0

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/landlog.test.js`, after `const B = ...`, add:

```js
const { execFileSync } = require('node:child_process');
const CFG = tmp('fankeel-landlog-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const version = require('../scripts/version.js');
const record = require('../scripts/record.js');
const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const RECORD = path.join(__dirname, '..', 'scripts', 'record.js');
const ENV = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG });
const FIELDS = ['要求: 把這個改動落地。', '做了什麼:', '  - 合併了任務分支', '為什麼這樣做: 照計畫走。',
    '驗過・沒驗過: 測試跑過；沒有真的推上去。', '還剩什麼: 沒有。', ''].join('\n');

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A repository with a version to bump, its profile opening a worktree, and a task started in it.
function started() {
    const dir = tmp('fankeel-landlog-e2e-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\n');
    fs.writeFileSync(path.join(dir, 'package.json'), '{\n  "name": "x",\n  "version": "0.1.0"\n}\n');
    fs.mkdirSync(path.join(dir, '.claude-plugin'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), '{\n  "name": "x",\n  "version": "0.1.0"\n}\n');
    fs.mkdirSync(path.join(dir, 'docs', '90-agent'), { recursive: true });
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\nbuild/\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: ENV });
    return { dir, wt: path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa') };
}

const recordWrite = (dir) => execFileSync(process.execPath, [RECORD, 'write', '--session', A, '--root', dir, '--config-dir', CFG],
    { encoding: 'utf8', input: FIELDS, env: ENV });
```

and at the end of `tests/landlog.test.js`, add:

```js
// The design's 成功條件, first bullet: stopped after merge and version, run again from the top.
test('interrupted after merge and version, a rerun bumps once, files one record and logs one done per step @slow', () => {
    const { dir, wt } = started();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\nTWO\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    const merged = land.main(['merge', '--session', A, '--root', dir]);
    assert.equal(merged.code, 0, merged.text);
    const bumped = version.main(['0.2.0', '--session', A], dir);
    assert.equal(bumped.code, 0, bumped.text);
    assert.equal(landlog.readLock(dir), null);
    // the session stops here; the rerun walks the whole order again
    const head = git(dir, 'rev-parse', 'HEAD');
    assert.deepEqual(land.main(['merge', '--session', A, '--root', dir]), { text: 'already done: merge ' + head, code: 0 });
    const again = version.main(['0.2.0', '--session', A], dir);
    assert.equal(again.code, 0, again.text);
    assert.match(again.text, /\(already\)/);
    const other = version.main(['0.3.0', '--session', A], dir);
    assert.equal(other.code, 1);
    assert.equal(other.text, 'fankeel version — the land-log has version done at 0.1.0 -> 0.2.0; 0.3.0 not set.');
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version, '0.2.0');
    const first = recordWrite(dir);
    const filed = /^filed: (\S+)#(\S+)$/m.exec(first);
    assert.ok(filed, first);
    assert.equal(recordWrite(dir), 'already done: record ' + filed[2] + '\n');
    const month = fs.readFileSync(path.join(dir, ...filed[1].split('/')), 'utf8');
    assert.equal((month.match(/<a id="r-/g) || []).length, 1);
    const data = registry.readSession(dir, A);
    const closing = record.fileClosing({ root: dir, projectRoot: dir, sessionId: A, data });
    record.fileClosing({ root: dir, projectRoot: dir, sessionId: A, data });
    const dones = fs.readFileSync(landlog.fileFor(dir, data), 'utf8').trim().split('\n')
        .map((l) => JSON.parse(l)).filter((r) => r.phase === 'done').map((r) => r.step).sort();
    assert.deepEqual(dones, ['card', 'merge', 'record', 'version'], closing.join('\n'));
    assert.equal(land.main(['resume', '--session', A, '--root', dir]).text.split('\n').pop(), 'next: none');
});

test('version.js with no --session finds the landing session by its lock, and a task with no land-log bumps as before @slow', () => {
    const { dir, wt } = started();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\nTWO\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    assert.equal(land.main(['merge', '--session', A, '--root', dir]).code, 0);
    assert.equal(version.main(['0.2.0'], dir).code, 0);
    assert.equal(landlog.readLock(dir), null);
    assert.deepEqual(landlog.state(landlog.fileFor(dir, registry.readSession(dir, A))).version,
        { phase: 'done', data: { from: '0.1.0', to: '0.2.0' } });
    assert.equal(version.main(['0.3.0'], dir).code, 0);
});
```

2. Run `node --test tests/landlog.test.js` and watch the two new tests fail (`version.main` takes `--session` as nothing and `0.3.0` is set; `record.js write` appends a 更正 section).

3. Write the implementation in `scripts/version.js`. After `const { execFileSync } = require('node:child_process');` (line 26), add:

```js
const registry = require('../lib/registry.js');
const landlog = require('../lib/landlog.js');
```

4. In `scripts/version.js`, before `function main(argv, root) {` (line 166), add:

```js
// docs/90-agent/plans/2026-11-14-land-log-design.md §1-2: the land this bump
// belongs to — `--session`, else whoever holds .fankeel/land.lock here — when its
// land-log exists. Null otherwise, and the bump goes as it always did.
function landOf(at, args) {
    const i = args.indexOf('--session');
    const sid = i === -1 ? (landlog.readLock(at) || {}).session : args[i + 1];
    if (typeof sid !== 'string' || !sid) return null;
    const data = registry.readSession(at, sid);
    const file = data ? landlog.fileFor(at, data) : null;
    return file && fs.existsSync(file) ? { sid, file } : null;
}
```

5. In `scripts/version.js` `main()`, replace `const next = args.find((a) => !a.startsWith('-'));` (line 179) with:

```js
    const si = args.indexOf('--session');
    const next = args.find((a, i) => !a.startsWith('-') && !(si !== -1 && i === si + 1));
```

and in `scripts/version.js`, replace the lines from `const before = readAll(at);` through the end of the `for (const row of before)` loop (lines 186-191) with:

```js
    const land = landOf(at, args);
    const was = land ? landlog.state(land.file).version : null;
    if (was && was.phase === 'done' && was.data.to !== next) {
        return { text: 'fankeel version — the land-log has version done at ' + was.data.from + ' -> ' + was.data.to + '; ' + next + ' not set.', code: 1 };
    }
    const before = readAll(at);
    const fresh = Boolean(land) && !(was && was.phase === 'done');
    const from = was && was.data.from ? was.data.from : before[0].version;
    if (fresh) landlog.begin(land.file, 'version', { from, to: next });
    const changed = [];
    for (const row of before) {
        if (row.version === next) continue;
        if (writeOne(at, row.file, next)) changed.push(row.file);
    }
```

and in `scripts/version.js`, directly above `// A manifest is code to lib/suite.js's blocker` (line 202), add:

```js
    if (fresh) landlog.done(land.file, 'version', { from, to: next });
    if (land) landlog.dropLock(at, land.sid);
```

6. Write the implementation in `scripts/record.js`. After `const handoff = require('../lib/handoff.js');` (line 26), add:

```js
const landlog = require('../lib/landlog.js');
```

7. In `scripts/record.js` `write()`, replace its first line `const { root, mine, projectRoot } = activeEntry(opts);` (line 207) with:

```js
    const { root, mine, projectRoot } = activeEntry(opts);
    // docs/90-agent/plans/2026-11-14-land-log-design.md §1: only once land.js merge
    // has opened a land-log; with none, a second write is still a 更正 section.
    const log = landlog.fileFor(root, mine);
    const logged = Boolean(log) && fs.existsSync(log);
    const had = logged ? landlog.state(log).record : null;
    if (had && had.phase === 'done') {
        process.stdout.write('already done: record ' + (had.data.anchor || '') + '\n');
        return;
    }
```

and in `scripts/record.js`, replace `fs.writeFileSync(file, head + section(mine.task || opts.session, day, anchor, fields, corrected));` (line 229) with:

```js
    if (logged) landlog.begin(log, 'record', { anchor });
    fs.writeFileSync(file, head + section(mine.task || opts.session, day, anchor, fields, corrected));
    if (logged) landlog.done(log, 'record', { anchor, file: rel });
```

8. In `scripts/record.js` `fileClosing()`, replace the two lines `const slug = path.basename(dir);` and `return fileRecords({ projectRoot, slug, files, message: 'docs: ' + slug + ' task card' });` (lines 734-735) with:

```js
        const slug = path.basename(dir);
        // The land-log's `card` step: logged once, when the card is in git (committed now or unchanged).
        const log = landlog.fileFor(root, data);
        const logged = Boolean(log) && fs.existsSync(log);
        const was = logged ? landlog.state(log).card : null;
        const open = logged && !(was && was.phase === 'done');
        if (open) landlog.begin(log, 'card', { slug });
        const lines = fileRecords({ projectRoot, slug, files, message: 'docs: ' + slug + ' task card' });
        if (open && lines.some((l) => /\/card\.md (committed|unchanged)$/.test(l))) landlog.done(log, 'card', { slug });
        return lines;
```

9. Run `node --test tests/landlog.test.js tests/record.test.js` and watch both files pass — `tests/record.test.js:91` (the 更正 section) included, since its task has no land-log.

10. Commit `feat: version.js and record.js read the land-log`.

11. Close the TODO entry with the sha of that commit, from the checkout this build runs in:

```
node scripts/todo.js done land-17 --sha <sha of step 10's commit> --session <this task's session id>
```

It rewrites `docs/90-agent/todo/land-17.md` to `state: done` with a `done.sha` line; land's `record.js write` later prints the `--record` line that links it.

12. Commit `docs: close land-17`.

## Coverage

| promise | task |
|---|---|
| 新增 `lib/landlog.js`：一個 task 一份 `.fankeel/build/task-<started>/land-log.jsonl`，每行 `{step, phase: "begin"\|"done", at, data}`；用 `fs.appendFileSync` 逐行附加，讀時略過最後一行殘缺的 JSON。 | Task 1 |
| 匯出 `begin(file, step, data)`、`done(file, step, data)`、`state(file)` → `{ [step]: {phase, data} }`；不另做框架。 | Task 1 |
| 記錄的步驟固定四個，都是重跑會重複副作用的：`merge`（data：base、sha）、`version`（data：from、to）、`record`（data：anchor）、`card`（task card commit）。 | Task 1（`STEPS`）、Task 2（merge）、Task 3（version、record、card） |
| `scripts/land.js merge`：步驟為 done 時印 `already done: merge <sha>` 並 exit 0，不再合併；begin 沒 done 時（中斷在合併中），檢查 sha 是否已在 HEAD 歷史裡 | Task 2 |
| `scripts/version.js <next>`：在 task 有 land-log 時，`version` 已 done 而 `<next>` 不等於紀錄的 `to` 時拒絕並印紀錄值；等於就照現行 :83 跳過。 | Task 3 |
| `scripts/record.js write`：`record` 已 done 時印 `already done: record <anchor>` 並不再附加新節；不改沒有 land-log 時的現行行為（anchor `-2`）。 | Task 3 |
| `scripts/land.js resume --session <id>`：印每一步的狀態與下一步該跑的指令，不自己執行；skills/fankeel-land/SKILL.md 失敗段（:386-388）改成「先跑 `land.js resume`」。 | Task 2（resume）；SKILL 那一半是 E 組 |
| push 不進紀錄：它是硬停，land 不跑它。 | Task 1（`STEPS` 沒有 push） |
| `land.js merge` 開跑前取 `.fankeel/land.lock`（用 lib/suitelock.js:147 的 `acquire`，owner 為 session id），在 `version` done 時由 version.js 釋放；鎖主是已結束的 session 時視為過期。 | Task 1（`takeLock`、`dropLock`）、Task 2（merge 取鎖）、Task 3（version.js 放鎖） |
| 取鎖前檢查主 checkout 目前在 `main`（或 profile 的 land 目標分支），不在就拒絕並印目前分支，這是 collide 判決 :78 的第二半。 | Task 2（`landTarget`：main，沒有 main 時 master；profile 沒有 land 目標分支這個鍵，`lib/profile.js:21-23` 只有 integration、push、archivePlan） |
| 另一個活著的 session 持鎖時，`land.js merge` 拒絕並印持鎖 session 的 task 與 stage，不等待。 | Task 2 |
| `tests/landlog.test.js`：模擬 merge done、version done 後中斷，重跑 `land.js merge`、`version.js` 同一版、`record.js write`：版號只升一次、record 只一節、log 每步各一個 done。 | Task 3 |
| `tests/land.test.js` 加：另一 live session 持鎖時 merge 被拒；主 checkout 不在 main 時被拒。 | Task 2 |
