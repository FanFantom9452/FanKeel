---
status: design-intent
last_verified: 2026-11-16
---

# 交棒後卡住要大聲說 — B 組 stuck 紀錄 Implementation Plan

**Goal:** session 紀錄多一份 `stuck` 清單與 `preanswer.deletes`，`task.js stuck` 寫入它，收工清單把每一筆 stuck 都列出來。
**Architecture:** `lib/registry.js` 擁有欄位與四個函式（`addStuck`、`stuckOf`、`unseenStuck`、`markStuckSeen`），並讓 `handover` 收第五參數 `deletes`；`scripts/task.js` 多一個薄薄的 `stuck` 指令呼叫 `addStuck`；`lib/queued.js` 的 `landList`/`writeLandList`/`landLines` 多一段 stuck。標「看過」的呼叫點屬 G 組，本組只交出函式。
**Tech Stack:** Node >=22.13（`package.json` engines），沒有依賴，`node --test`。
**Spec:** [2026-11-16-away-stuck-design.md](2026-11-16-away-stuck-design.md)（§2 第三點的 registry 端、§5 第一與第四點）；介面合約：[2026-11-16-away-stuck-index.md](2026-11-16-away-stuck-index.md) `## 共用介面`
**Planned at:** f0d5061e9

## Global Constraints

- Node `>=22.13`（`package.json:8`）；不得新增任何依賴。
- 測試是 `node --test`（`package.json:11`：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`）；implementer 只跑自己的測試檔。
- `lib/` 不得 require `scripts/` 或 `hooks/`（CONTRIBUTING.md「Core logic」列）。
- 每個匯出的名字都要有 importer，測試也算（CONTRIBUTING.md「Tests」列、`tests/source.test.js:144`）。
- 新檔要先 `git add` 才看得到（`tests/source.test.js` 只讀 tracked 檔）：三個新測試檔建立後立刻 stage。
- `'use strict'`，4 空白縮排，CommonJS。
- `scripts/task.js` 的新指令照現有指令：登記在 `COMMANDS`（`scripts/task.js:1980`，`VERBS` 由它的 key 生出，`:2054`），在 `USAGE`（`:2002`）列一行，經 `requireSession(opts)` 取 `--session`，錯誤用 `fail()`（印到 stdout、exit 1，`:176-179`），字串旗標登記在 `STRING_FLAGS`（`:193`）。沒有測試列舉 task.js 的全部指令，`USAGE` 是唯一的清單。
- `scripts/task.js`（2074 行）與 `lib/registry.js`（1444 行）的 `Modify:` 一律帶行號範圍（`READ_CAP` 1500，`lib/plantasks.js:423`）。
- 共用介面的形狀照索引原文，不得改：`handover(projectRoot, sessionId, answers, rules, deletes)`、`data.preanswer.deletes`、`addStuck(...) → boolean`、`unseenStuck(data)`、`markStuckSeen(...) → number`、`task.js stuck` 印 `已記下，結束這個回合`、`landLines` 的 `  s<n>. <why> · <run 或 —>`。

## Risks

- `update()` 在 `change` 回 `false` 時也回 `true`（`lib/registry.js:473`），所以 `addStuck` 不能直接回 `update` 的結果，否則非 active 的 task 會回 `true` — Task 1 — 用一個 `wrote` 旗標，並以「stood-down 的紀錄回 false」測試先確認。
- `clearAway`（`lib/registry.js:829-837`）在人回來的第一個 prompt 清掉 away 欄位；若它也清 `stuck`，land 的收工清單就列不到看過的 stuck — Task 1 — 不改 `clearAway`，並以「leave 後 clearAway，stuck 還在」測試鎖住。
- `queuedIn`（`lib/queued.js:66-92`）把 queued.sh 裡跟在一筆項目後的 `#` 行讀成那筆的指令；stuck 段若緊貼在 queued 段後面，第二次 `writeLandList` 會把 stuck 讀成指令 — Task 3 — stuck 段前面放一個空行（與 later 段同樣做法），並以「寫兩次不多出 queued」測試確認。
- 多行的 why 或 run 寫進 queued.sh 會留下一行沒註解的活指令 — Task 3 — 一律把空白壓成一格，測試檢查檔內沒有非 `#` 的行。
- `STRING_FLAGS` 多了 `run`，從右邊剝旗標時 `note "... --run x" --session S` 的 `--run x` 會被當旗標 — Task 2 — 只有出現在文字最右端才會被剝，與既有 `--task`、`--route` 同樣行為；不另外處理。

## Task 1: registry 的 stuck 欄位與 handover 的 deletes

**Files:**
- Modify: `lib/registry.js:898-941` — `leave` 寫 `deletes: []`；`handover` 收第五參數 `deletes`；在 `handedOver`（:930）之後、`STOPPED_COMMAND_MAX`（:941）之前新增 `STUCK_BY`、`STUCK_KEEP`、`stuckOf`、`unseenStuck`、`addStuck`、`markStuckSeen`
- Modify: `lib/registry.js:1351-1444` — `module.exports` 加 `stuckOf`、`unseenStuck`、`addStuck`、`markStuckSeen`
- Read: `lib/registry.js:520` — `isRecord`
- Read: `lib/registry.js:464-476` — `update()` 的回傳語意
- Read: `lib/registry.js:829-837` — `clearAway` 不碰 `stuck`
- Read: `tests/tmp.js` — 測試暫存目錄
- Test: `tests/registry-stuck.test.js`

**Interfaces:**
- Consumes: none
- Produces: `handover(projectRoot: string, sessionId: string, answers: object, rules: string[]|null, deletes: string[]) → boolean`，寫 `data.preanswer.deletes`（副本，非陣列時 `[]`）；`leave(...)` 的 preanswer 一律 `deletes: []`；`stuckOf(data) → Array<{ at, why, run, by, seen? }>`；`unseenStuck(data) → Array<{ at: string, why: string, run: string|null, by: string }>`；`addStuck(projectRoot, sessionId, { why: string, run?: string, by: 'model'|'gate'|'stop'|'StopFailure' }) → boolean`；`markStuckSeen(projectRoot, sessionId) → number`

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/registry-stuck.test.js`, then `git add tests/registry-stuck.test.js`:

In `tests/registry-stuck.test.js`:

```js
'use strict';

// docs/90-agent/plans/2026-11-16-away-stuck-design.md §2, §5: the handover's
// approved deletions travel as preanswer.deletes, and a task that has nothing
// left it can do leaves a stuck entry, marked seen once the user is back.

const test = require('node:test');
const assert = require('node:assert/strict');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000b1';

function fresh(extra) {
    const root = tmp('fankeel-registry-stuck-');
    registry.writeSession(root, SID, Object.assign({
        task: 'stuck test', route: ['plan', 'build', 'verify', 'land'], stage: 'build', active: true,
        started: '2026-11-16T00:00:00.000Z', updated: new Date().toISOString(),
    }, extra));
    return root;
}
const read = (root) => registry.readSession(root, SID);
const iso = (s) => typeof s === 'string' && new Date(Date.parse(s)).toISOString() === s;

test('handover stores a copy of deletes; anything not an array is []', () => {
    const root = fresh();
    const list = ['src/old.js', 'docs/gone.md'];
    assert.equal(registry.handover(root, SID, { build: 'Recommended' }, [], list), true);
    list.push('src/late.js');
    const d = read(root);
    assert.ok(registry.handedOver(d));
    assert.deepEqual(d.preanswer.deletes, ['src/old.js', 'docs/gone.md']);
    registry.handover(root, SID, { build: 'Recommended' }, [], 'src/old.js');
    assert.deepEqual(read(root).preanswer.deletes, []);
    registry.handover(root, SID, { build: 'Recommended' }, []);
    assert.deepEqual(read(root).preanswer.deletes, []);
});

test('leave writes deletes: [] whatever it was before', () => {
    const root = fresh();
    registry.handover(root, SID, { build: 'Recommended' }, [], ['src/old.js']);
    registry.leave(root, SID, { build: 'Recommended' }, []);
    assert.deepEqual(read(root).preanswer.deletes, []);
});

test('addStuck appends newest last as { at, why, run, by }', () => {
    const root = fresh();
    assert.equal(registry.addStuck(root, SID, { why: 'rm src/old.js 被擋', run: 'rm src/old.js', by: 'model' }), true);
    assert.equal(registry.addStuck(root, SID, { why: '交棒中推了 3 次沒有進展', by: 'stop' }), true);
    const s = read(root).stuck;
    assert.equal(s.length, 2);
    assert.deepEqual(Object.keys(s[0]).sort(), ['at', 'by', 'run', 'why']);
    assert.ok(iso(s[0].at));
    assert.equal(s[0].why, 'rm src/old.js 被擋');
    assert.equal(s[0].run, 'rm src/old.js');
    assert.equal(s[0].by, 'model');
    assert.equal(s[1].run, null);
    assert.equal(s[1].by, 'stop');
});

test('addStuck refuses a stood-down task, an empty why and an unknown by', () => {
    const down = fresh({ active: false });
    assert.equal(registry.addStuck(down, SID, { why: 'x', by: 'model' }), false);
    assert.equal(read(down).stuck, undefined);
    const root = fresh();
    assert.equal(registry.addStuck(root, SID, { why: '   ', by: 'model' }), false);
    assert.equal(registry.addStuck(root, SID, { why: 'x', by: 'user' }), false);
    assert.equal(registry.addStuck(root, SID, null), false);
    assert.equal(read(root).stuck, undefined);
});

test('every by the interface names is taken', () => {
    const root = fresh();
    for (const by of ['model', 'gate', 'stop', 'StopFailure']) assert.equal(registry.addStuck(root, SID, { why: by, by }), true);
    assert.deepEqual(read(root).stuck.map((e) => e.by), ['model', 'gate', 'stop', 'StopFailure']);
});

test('unseenStuck lists the entries with no seen, in order; no field is []', () => {
    assert.deepEqual(registry.unseenStuck({}), []);
    assert.deepEqual(registry.unseenStuck(null), []);
    const data = { stuck: [
        { at: '2026-11-16T01:00:00.000Z', why: 'a', run: null, by: 'model', seen: '2026-11-16T02:00:00.000Z' },
        { at: '2026-11-16T03:00:00.000Z', why: 'b', run: 'git push', by: 'gate' },
        { at: '2026-11-16T04:00:00.000Z', why: 'c', run: null, by: 'StopFailure' },
    ] };
    assert.deepEqual(registry.unseenStuck(data), [
        { at: '2026-11-16T03:00:00.000Z', why: 'b', run: 'git push', by: 'gate' },
        { at: '2026-11-16T04:00:00.000Z', why: 'c', run: null, by: 'StopFailure' },
    ]);
    assert.equal(registry.stuckOf(data).length, 3);
});

test('markStuckSeen marks each unseen entry once and returns how many', () => {
    const root = fresh();
    registry.addStuck(root, SID, { why: 'one', by: 'model' });
    registry.addStuck(root, SID, { why: 'two', by: 'stop' });
    assert.equal(registry.markStuckSeen(root, SID), 2);
    const first = read(root).stuck;
    assert.ok(first.every((e) => iso(e.seen)));
    assert.deepEqual(registry.unseenStuck(read(root)), []);
    assert.equal(registry.markStuckSeen(root, SID), 0);
    registry.addStuck(root, SID, { why: 'three', by: 'model' });
    assert.deepEqual(registry.unseenStuck(read(root)).map((e) => e.why), ['three']);
    assert.equal(registry.markStuckSeen(root, SID), 1);
    const after = read(root).stuck;
    assert.equal(after[0].seen, first[0].seen);
    assert.equal(after[1].seen, first[1].seen);
});

test('markStuckSeen on a record with no stuck is 0', () => {
    assert.equal(registry.markStuckSeen(fresh(), SID), 0);
});

test('clearAway keeps the stuck list: land lists the seen ones too', () => {
    const root = fresh();
    registry.leave(root, SID, { build: 'Recommended' }, []);
    registry.addStuck(root, SID, { why: 'kept', by: 'model' });
    registry.clearAway(root, SID);
    const d = read(root);
    assert.equal(d.leavingAt, undefined);
    assert.deepEqual(d.stuck.map((e) => e.why), ['kept']);
});

test('the list keeps the newest 50', () => {
    const root = fresh();
    for (let i = 1; i <= 51; i++) registry.addStuck(root, SID, { why: 'w' + i, by: 'stop' });
    const s = read(root).stuck;
    assert.equal(s.length, 50);
    assert.equal(s[0].why, 'w2');
    assert.equal(s[49].why, 'w51');
});
```

2. Run it and watch it fail.

```
node --test tests/registry-stuck.test.js
```

Expected: `registry.addStuck is not a function` and `preanswer.deletes` undefined.

3. Write the implementation. In `lib/registry.js`, `leave()` (`:905-913`): replace the `data.preanswer = ...` line with:

```js
        data.preanswer = { answers, stops: PREANSWER_STOPS.slice(), at, rules: Array.isArray(rules) ? rules.slice() : null, deletes: [] };
```

4. In `lib/registry.js`, replace the comment and body of `handover()` (`:915-926`) with:

```js
// docs/99-archive/2026-11-11-plan-handover-design.md §3: the plan gate's
// option one. The pre-answers and handoverAt land in one write. Unlike
// leavingAt, the user's next prompt does not clear it: `task` and `down` do.
// docs/90-agent/plans/2026-11-16-away-stuck-design.md §2: `deletes` is the
// plan's Delete: list the user saw in that question (hooks/resume.js passes
// it); lib/guard.js lets exactly those paths through. A copy, [] when absent.
function handover(projectRoot, sessionId, answers, rules, deletes) {
    const list = Array.isArray(deletes) ? deletes.filter((p) => typeof p === 'string' && p) : [];
    return update(projectRoot, sessionId, (data) => {
        if (data.active !== true) return false;
        const at = Date.now();
        data.handoverAt = new Date(at).toISOString();
        data.preanswer = { answers, stops: PREANSWER_STOPS.slice(), at, rules: Array.isArray(rules) ? rules.slice() : null, deletes: list.slice() };
        return true;
    });
}
```

5. In `lib/registry.js`, directly after `handedOver()` (ends `:930`), add:

```js
// docs/90-agent/plans/2026-11-16-away-stuck-design.md §5: where a handed-over
// or away task stopped with nothing left it could do, and the line the user
// has to type. `task.js stuck` writes `by: 'model'`, hooks/gate.js `gate`,
// hooks/stop.js `stop`, hooks/stop-failure.js `StopFailure`. Newest last,
// the newest STUCK_KEEP kept. An entry is `seen` once the user next speaks
// (hooks/inject.js calls markStuckSeen); land's 收工清單 lists all of them,
// seen or not, so clearAway leaves the list alone and only `task` drops it.
const STUCK_BY = ['model', 'gate', 'stop', 'StopFailure'];
const STUCK_KEEP = 50;

function stuckOf(data) {
    const s = data && data.stuck;
    return (Array.isArray(s) ? s : []).filter((e) => isRecord(e) && typeof e.at === 'string' && typeof e.why === 'string');
}

function unseenStuck(data) {
    return stuckOf(data)
        .filter((e) => e.seen === undefined)
        .map((e) => ({ at: e.at, why: e.why, run: typeof e.run === 'string' ? e.run : null, by: e.by }));
}

// update() says true for a change that wrote nothing, so `wrote` is what
// tells a stood-down record apart.
function addStuck(projectRoot, sessionId, entry) {
    const e = isRecord(entry) ? entry : {};
    const why = String(e.why == null ? '' : e.why).trim();
    if (!why || !STUCK_BY.includes(e.by)) return false;
    const run = typeof e.run === 'string' && e.run.trim() ? e.run.trim().slice(0, STOPPED_COMMAND_MAX) : null;
    let wrote = false;
    const ok = update(projectRoot, sessionId, (data) => {
        if (data.active !== true) return false;
        const list = stuckOf(data);
        list.push({ at: new Date().toISOString(), why, run, by: e.by });
        data.stuck = list.slice(-STUCK_KEEP);
        wrote = true;
        return true;
    });
    return Boolean(ok) && wrote;
}

function markStuckSeen(projectRoot, sessionId) {
    let marked = 0;
    const ok = update(projectRoot, sessionId, (data) => {
        if (!Array.isArray(data.stuck)) return false;
        const at = new Date().toISOString();
        for (const e of data.stuck) {
            if (isRecord(e) && e.seen === undefined) { e.seen = at; marked++; }
        }
        return marked > 0;
    });
    return ok ? marked : 0;
}
```

`STOPPED_COMMAND_MAX` is declared at `:941`, below this block; it is a `const` read only when `addStuck` runs, after the module has loaded, so the order is safe. Move the block below `:941` if a linter in the tree complains about use before definition.

6. In `lib/registry.js`, in `module.exports` (`:1351`), directly after `handedOver,` add:

```js
    stuckOf,
    unseenStuck,
    addStuck,
    markStuckSeen,
```

7. Run it and watch it pass.

```
node --test tests/registry-stuck.test.js tests/task-away.test.js tests/registry-later.test.js
```

8. Commit: `git add lib/registry.js tests/registry-stuck.test.js` and commit `registry: stuck list and preanswer.deletes`.

## Task 2: `task.js stuck`

**Files:**
- Modify: `scripts/task.js:191-205` — `STRING_FLAGS` 加 `run`
- Modify: `scripts/task.js:1166-1170` — `cmdTask` 換新 task 時一併刪 `d.stuck`
- Modify: `scripts/task.js:1914-2037` — `cmdAway` 之後新增 `cmdStuck`；`COMMANDS` 與 `USAGE` 各加一項
- Read: `tests/tmp.js` — 測試暫存目錄
- Read: `tests/task-away.test.js` — 呼叫 task.js 的寫法
- Test: `tests/task-stuck.test.js`

**Interfaces:**
- Consumes: `registry.addStuck(projectRoot, sessionId, { why, run?, by: 'model' }) → boolean`，在 `lib/registry.js`（Task 1）
- Produces: `node scripts/task.js stuck "<why>" [--run "<cmd>"] --session <id>` — stdout 一行 `已記下，結束這個回合`、exit 0；沒有 why 時 exit 1、stdout 印 `Say where it is stuck: stuck "<why>" [--run "<the command>"] --session <id>`；`task "<new>"` 刪掉 `stuck`

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/task-stuck.test.js`, then `git add tests/task-stuck.test.js`:

In `tests/task-stuck.test.js`:

```js
'use strict';

// docs/90-agent/plans/2026-11-16-away-stuck-design.md §5: `task.js stuck` is
// the loud stop — where the task is stuck and the line the user has to type,
// recorded by: 'model', then the turn ends.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000b2';

function run(dir, args) {
    const cfg = path.join(dir, 'cfg');
    return spawnSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}
function ok(dir, args) {
    const r = run(dir, args);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return r.stdout;
}
const entry = (dir) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));

function started() {
    const dir = tmp('fankeel-task-stuck-');
    ok(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'plan,build,verify,land']);
    return dir;
}

test('stuck records why, run and by: model, and prints one line', () => {
    const dir = started();
    assert.equal(ok(dir, ['stuck', 'rm src/old.js 被擋', '--run', 'rm src/old.js', '--session', MINE]), '已記下，結束這個回合\n');
    const s = entry(dir).stuck;
    assert.equal(s.length, 1);
    assert.equal(s[0].why, 'rm src/old.js 被擋');
    assert.equal(s[0].run, 'rm src/old.js');
    assert.equal(s[0].by, 'model');
    assert.equal(typeof s[0].at, 'string');
});

test('stuck with no --run stores run null; a second goes after the first', () => {
    const dir = started();
    ok(dir, ['stuck', 'first', '--session', MINE]);
    ok(dir, ['stuck', 'second', 'one', '--session', MINE]);
    const s = entry(dir).stuck;
    assert.deepEqual(s.map((e) => e.why), ['first', 'second one']);
    assert.equal(s[0].run, null);
});

test('stuck with no why exits 1 and prints its usage', () => {
    const dir = started();
    const r = run(dir, ['stuck', '--session', MINE]);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /stuck "<why>" \[--run "<the command>"\] --session <id>/);
    assert.equal(entry(dir).stuck, undefined);
});

test('stuck on a stood-down entry exits 1 and writes nothing', () => {
    const dir = started();
    ok(dir, ['down', '--session', MINE]);
    const r = run(dir, ['stuck', 'late', '--session', MINE]);
    assert.equal(r.status, 1);
    assert.equal(entry(dir).stuck, undefined);
});

test('--run with no value is refused like every string flag', () => {
    const dir = started();
    const r = run(dir, ['stuck', 'why', '--session', MINE, '--run']);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /--run needs a value/);
});

test('help lists stuck', () => {
    assert.match(ok(tmp('fankeel-task-stuck-help-'), ['help']), /^ {2}stuck "<why>" \[--run "<cmd>"\]/m);
});

test('a new task drops the old task\'s stuck list', () => {
    const dir = started();
    ok(dir, ['stuck', 'old', '--session', MINE]);
    ok(dir, ['task', 'y', '--session', MINE]);
    assert.equal(entry(dir).stuck, undefined);
});
```

2. Run it and watch it fail.

```
node --test tests/task-stuck.test.js
```

Expected: `No such command: stuck`.

3. Write the implementation. In `scripts/task.js`, in `STRING_FLAGS` (`:193-204`), after `render: 'render',` add:

```js
    run: 'run',
```

4. In `scripts/task.js`, `cmdTask` (`:1166-1170`): replace line `:1170` with:

```js
        delete d.stopped; delete d.leavingAt; delete d.awayAt; delete d.handoverAt; delete d.gateAnswered;
        // Where the last task got stuck is that task's (lib/registry.js addStuck).
        delete d.stuck;
```

5. In `scripts/task.js`, directly after `cmdAway` (ends `:1929`), add:

```js
// docs/90-agent/plans/2026-11-16-away-stuck-design.md §5: the loud stop. A
// task with nothing left it can do records where it is stuck and the line the
// user has to type (lib/registry.js addStuck, by: 'model'), then ends the turn;
// hooks/stop.js lets a turn with an unseen one end, and the user's next prompt
// shows it first. Not `park`: lib/handoff.js already calls a stage agent's
// wait `parked`.
const STUCK_USAGE = 'Say where it is stuck: stuck "<why>" [--run "<the command>"] --session <id>';

function cmdStuck(root, opts) {
    const why = opts.positional.join(' ').trim();
    if (!why) fail(STUCK_USAGE);
    const id = requireSession(opts);
    const current = registry.readSession(root, id);
    if (!current || current.active !== true) fail('No active entry for this session under ' + root);
    if (!registry.addStuck(root, id, { why, run: opts.run, by: 'model' })) fail('Could not write the entry.');
    return '已記下，結束這個回合';
}
```

6. In `scripts/task.js`, in `COMMANDS` (`:1980-2000`), after `away: cmdAway,` add:

```js
    stuck: cmdStuck,
```

7. In `scripts/task.js`, in `USAGE`, after the two `away [<stage>[=暫停]...]` lines (`:2025-2026`) add:

```js
    '  stuck "<why>" [--run "<cmd>"]     nothing left this task can do: record where, and the',
    '                                    line the user has to type; then end the turn',
```

8. Run it and watch it pass.

```
node --test tests/task-stuck.test.js tests/task-away.test.js tests/argv.test.js
```

9. Commit: `git add scripts/task.js tests/task-stuck.test.js` and commit `task: stuck verb`.

## Task 3: 收工清單的 stuck 段

**Files:**
- Modify: `lib/queued.js` — `landList` 多回 `stuck`；`writeLandList` 寫 stuck 段、三者全空才回 `null`；`landLines` 在最後印 `  s<n>.` 行
- Read: `tests/tmp.js` — 測試暫存目錄
- Test: `tests/queued-stuck.test.js`

**Interfaces:**
- Consumes: `registry.stuckOf(data) → Array<{ at, why, run, by, seen? }>`，在 `lib/registry.js`（Task 1）
- Produces: `landList(data) → { queued, later, stuck }`，`stuck` 是全部 stuck（看過的也列）、原順序；`writeLandList(file, data, headOf)` 在 `list.queued`、`list.later`、`list.stuck` 全空時才回 `null`，queued.sh 結尾多 `# s<n>. <why> · <run 或 —>`；`landLines(file, list)` 最後每筆一行 `  s<n>. <why> · <run 或 —>`，有 stuck 時標題括號裡多 `、<n> 筆卡住`

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/queued-stuck.test.js`, then `git add tests/queued-stuck.test.js`:

In `tests/queued-stuck.test.js`:

```js
'use strict';

// docs/90-agent/plans/2026-11-16-away-stuck-design.md §5: land's 收工清單
// lists every stuck entry, the seen ones too, after what was queued and what
// is left for the user's hands.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { landList, writeLandList, landLines } = require('../lib/queued.js');

const STUCK = [
    { at: '2026-11-16T01:00:00.000Z', why: 'rm src/old.js 被擋', run: 'rm src/old.js', by: 'model', seen: '2026-11-16T02:00:00.000Z' },
    { at: '2026-11-16T03:00:00.000Z', why: '交棒中推了 3 次沒有進展', run: null, by: 'stop' },
];
const QUEUED = { kind: 'push', command: 'git push origin main', at: Date.parse('2026-11-16T00:30:00Z'), queued: true, why: 'push' };
const file = () => path.join(tmp('fankeel-queued-stuck-'), 'queued.sh');
const live = (text) => text.split('\n').filter((l) => l && !l.startsWith('#'));

test('landList carries every stuck entry, seen ones too, in order', () => {
    const l = landList({ stuck: STUCK });
    assert.deepEqual(l.stuck.map((e) => e.why), ['rm src/old.js 被擋', '交棒中推了 3 次沒有進展']);
    assert.deepEqual(landList({}).stuck, []);
});

test('a list holding only stuck entries is written, not null', () => {
    const f = file();
    const list = writeLandList(f, { stuck: STUCK }, () => null);
    assert.notEqual(list, null);
    const text = fs.readFileSync(f, 'utf8');
    assert.match(text, /^#!\/usr\/bin\/env bash/);
    assert.match(text, /^# s1\. rm src\/old\.js 被擋 · rm src\/old\.js$/m);
    assert.match(text, /^# s2\. 交棒中推了 3 次沒有進展 · —$/m);
    assert.doesNotMatch(text, /queued while you were away/);
    assert.deepEqual(live(text), []);
});

test('landLines ends with one s<n> line per stuck entry and counts them', () => {
    const f = file();
    const lines = landLines(f, writeLandList(f, { stuck: STUCK }, () => null));
    assert.match(lines, /（0 條排隊、0 條親手做、2 筆卡住）/);
    assert.deepEqual(lines.split('\n').slice(-2), ['  s1. rm src/old.js 被擋 · rm src/old.js', '  s2. 交棒中推了 3 次沒有進展 · —']);
});

test('stuck lines come after the queued and the later lines', () => {
    const f = file();
    const lines = landLines(f, writeLandList(f, { stopped: [QUEUED], later: ['Task 2 — 手機上按一次'], stuck: [STUCK[1]] }, () => null)).split('\n');
    const q = lines.indexOf('  1. push · git push origin main');
    const h = lines.indexOf('  h1. Task 2 — 手機上按一次');
    const s = lines.indexOf('  s1. 交棒中推了 3 次沒有進展 · —');
    assert.ok(q > 0 && h > q && s > h, lines.join('\n'));
    assert.equal(s, lines.length - 1);
});

test('no stuck leaves the header as it was', () => {
    const f = file();
    assert.match(landLines(f, writeLandList(f, { stopped: [QUEUED] }, () => null)), /（1 條排隊、0 條親手做）/);
});

test('a why or run spanning lines stays one commented line', () => {
    const f = file();
    const list = writeLandList(f, { stuck: [{ at: '2026-11-16T05:00:00.000Z', why: 'a\nrm -rf build', run: 'x\ny', by: 'model' }] }, () => null);
    assert.deepEqual(live(fs.readFileSync(f, 'utf8')), []);
    assert.match(landLines(f, list), /^ {2}s1\. a rm -rf build · x y$/m);
});

test('a second write reads no stuck line back as a queued command', () => {
    const f = file();
    const data = { stopped: [QUEUED], stuck: STUCK };
    writeLandList(f, data, () => null);
    const again = writeLandList(f, data, () => null);
    assert.equal(again.queued.length, 1);
    const text = fs.readFileSync(f, 'utf8');
    assert.equal(text.match(/^# s1\./gm).length, 1);
    assert.match(text, /1 command\(s\) queued/);
});

test('nothing queued, nothing later and no stuck is still null', () => {
    const f = file();
    assert.equal(writeLandList(f, { stopped: [], stuck: [] }, () => null), null);
    assert.equal(fs.existsSync(f), false);
});
```

2. Run it and watch it fail.

```
node --test tests/queued-stuck.test.js
```

Expected: `l.stuck` undefined, and a stuck-only list returning `null`.

3. Write the implementation. In `lib/queued.js`, replace the require line (`:10`) with:

```js
const { stoppedOf, notesOf, laterOf, stuckOf } = require('./registry.js');
```

4. In `lib/queued.js`, replace `landList` (`:57-61`) with:

```js
function landList(data) {
    const legacy = notesOf(data).filter((n) => LATER.test(n)).map((n) => n.replace(LATER, ''));
    const later = legacy.concat(laterOf(data).filter((l) => !legacy.includes(l)));
    // docs/90-agent/plans/2026-11-16-away-stuck-design.md §5: every stuck
    // entry, seen or not — land is where the user reads all of them at once.
    return { queued: queuedOf(data), later, stuck: stuckOf(data) };
}

// One line whatever the why or run held: a newline here would put a live
// line into a file the user runs.
const oneLine = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const stuckLine = (e) => oneLine(e.why) + ' · ' + (oneLine(e.run) || '—');
```

5. In `lib/queued.js`, replace `writeLandList` (`:94-107`) with:

```js
function writeLandList(file, data, headOf) {
    const list = landList(data);
    const key = (e) => [stamp(e.at), e.kind, e.cwd || '', e.command].join('\0');
    const fresh = new Set(list.queued.map(key));
    list.queued = queuedIn(file).filter((e) => !fresh.has(key(e))).concat(list.queued);
    if (!list.queued.length && !list.later.length && !list.stuck.length) return null;
    const later = list.later.length
        ? ['', '# 晚點親手做（hands，已記 TODO）:'].concat(list.later.map((l, i) => '# h' + (i + 1) + '. ' + l)).join('\n') + '\n'
        : '';
    // Rebuilt from the record every time; the blank line ahead of it is what
    // keeps queuedIn from reading it back as the last queued entry's command.
    const stuck = list.stuck.length
        ? ['', '# 交棒中卡住過（stuck）:'].concat(list.stuck.map((e, i) => '# s' + (i + 1) + '. ' + stuckLine(e))).join('\n') + '\n'
        : '';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // A list of later notes alone is not "0 command(s) queued while you were away".
    fs.writeFileSync(file, (list.queued.length ? queuedScript(list.queued, headOf) : '#!/usr/bin/env bash\n') + later + stuck);
    return list;
}
```

6. In `lib/queued.js`, replace `landLines` (`:109-115`) with:

```js
function landLines(file, list) {
    if (!list) return '收工清單：沒有排隊的動作';
    const stuck = Array.isArray(list.stuck) ? list.stuck : [];
    const out = ['收工清單：' + file.replace(/\\/g, '/') + '（' + list.queued.length + ' 條排隊、' + list.later.length + ' 條親手做'
        + (stuck.length ? '、' + stuck.length + ' 筆卡住' : '') + '）— land 的報告逐條列出：'];
    list.queued.forEach((e, i) => out.push('  ' + (i + 1) + '. ' + e.kind + ' · ' + String(e.command).split('\n')[0]));
    list.later.forEach((l, i) => out.push('  h' + (i + 1) + '. ' + l));
    stuck.forEach((e, i) => out.push('  s' + (i + 1) + '. ' + stuckLine(e)));
    return out.join('\n');
}
```

7. Run it and watch it pass.

```
node --test tests/queued-stuck.test.js tests/land-queue.test.js tests/registry-later.test.js
```

8. Commit: `git add lib/queued.js tests/queued-stuck.test.js` and commit `queued: stuck section on the 收工清單`.

## Coverage

| promise | task |
|---|---|
| `hooks/resume.js` 在寫交棒時把同一份清單傳給 `registry.handover(..., deletes)`，存成 `preanswer.deletes`。`task.js away` 不帶清單（`deletes` 為空），刪檔照舊排隊。 | Task 1（registry 端：`handover` 第五參數、`leave` 的 `deletes: []`；`hooks/resume.js` 的呼叫屬 D 組） |
| `node scripts/task.js stuck "<卡在哪>" [--run "<要人打的那一行>"] --session <id>`：在 session 紀錄的 `stuck` 清單（新的在後）加一筆 `{ at, why, run, by: 'model' }`，印「已記下，結束這個回合」。不叫 `park` | Task 1（`addStuck`）、Task 2（指令） |
| 一筆 stuck 在使用者下一次真的開口（第 7 節）時算看過，標 `seen: <at>`；land 的收工清單（`writeLandList`）列出全部 stuck，看過的也列。 | Task 1（`markStuckSeen`、`unseenStuck`；呼叫點屬 G 組）、Task 3（收工清單） |
