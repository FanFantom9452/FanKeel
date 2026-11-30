---
status: design-intent
last_verified: 2026-11-29
---

# F1 down — card on every stand-down, `--reason`, worktree TODO ids Implementation Plan

**Goal:** `task.js down` writes and files the task card every time, records `--reason` as `downReason`, and `foundRefusal` accepts TODO ids filed in the task's worktree.
**Architecture:** `cmdDown` (scripts/task.js) drops its land-only gate around `record.js fileClosing`, and stamps `downAt` (plus `downReason` when given) on the entry in the same `registry.update`. `fileClosing` (scripts/record.js) ends the last stage row at `downAt` for an entry with no land record, so writing the card a second time composes the same bytes and `fileRecords` says `unchanged`. `foundRefusal` reads TODO ids from the main project and, while it exists on disk, the same project inside the task's worktree, and takes the union.
**Tech Stack:** Node >=22.13 (package.json `engines`), `node:test`, `node:util` `parseArgs` via `parseArgv`, git CLI; no dependencies.
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- No `CLAUDE.md` in this repository; CONTRIBUTING.md is the convention file. `scripts/*.js` are thin wrappers over `lib/`; nothing in `lib/` requires `scripts/` (CONTRIBUTING.md:20-21). This group touches no `lib/` file: `lib/taskcard.js` is group F2's, read only.
- Tests are `node --test` files under `tests/`, temp dirs from `tests/tmp.js`. A new test file must be `git add`ed before `tests/source.test.js` can see it, and every exported name needs an importer (CONTRIBUTING.md:24). No new export is added here.
- Node `>=22.13` (package.json:7-9). No new dependency (CONTRIBUTING.md:41).
- Fast suite is `npm run test:fast` (`--test-skip-pattern=@slow`, package.json:12); an implementer runs only its own test file.
- Four-space indentation, `'use strict'` at the top of every test file, as in tests/down-card.test.js and tests/todo-found.test.js.
- `task.js` flags: a string flag is a row in `STRING_FLAGS` (scripts/task.js:196-210); a declared flag given no value fails `--<flag> needs a value.` (scripts/task.js:238).
- Interface shapes from the index `## 共用介面` are exact: `node scripts/task.js down --session <id> --reason "<字>"` writes the string to the entry's `downReason` (string; no key when not given); `task.js down` calls `fileClosing({ root, projectRoot, sessionId, data })` every time, filing the `land.md` present at that moment into `docs/90-agent/records/task-<started>/`.
- `scripts/task.js` is 2713 lines (over `READ_CAP` 1500): every `Modify:` on it names a range.
- `downReason` and `downAt` are new registry entry keys (`downAt` is a 共用介面 row, F1 to F2 and L); group L documents both in `docs/90-agent/reference/registry.md`, which is not edited here.
- tests/down-card.test.js card-header assertions accept both `land: not recorded` and `狀態：收尾沒記錄` (共用介面 row "tests/down-card.test.js 卡頭斷言"), so they stay green before and after F2 replaces that line.

## Risks

- Tests that run `task.js down` off land (39 test files call `'down'`, e.g. tests/task-down-land.test.js:53, tests/task-control.test.js:400) now also get `record:` lines and a git commit in their temp repo — Task 1 — the implementer greps `tests/` for `'down'` assertions that pin the whole output (`assert.equal(out, …)`) before editing; tests/task-down-land.test.js only `doesNotMatch(/^land: not recorded/m)`, which still holds.
- A down in a directory that is no git repository makes `fileRecords` print `record: … written, not committed — …` instead of failing — Task 1 — the implementer confirms `fileRecords` (scripts/record.js:740-744) is the catch, so `down` still exits 0.
- An entry with no `started` makes `fileClosing` return `record: card not written — the record has no task directory.` on every down — Task 1 — kept: it is said, never blocking, and it is true.
- `parseArgs` is given only the head of argv for some verbs (scripts/task.js:217-222) — Task 1 — the implementer checks `down` passes `--reason <words>` through the head, by running the new test.
- A worktree path in the entry is relative to the registry root (scripts/task.js:1689) — Task 2 — `todoRoots` resolves it with `path.resolve(root, wt.path)`, as `renderRefusal` does at scripts/task.js:970.

## Task 1: down writes the card every time, with `--reason` and a fixed end

**Covers:** R13, R9
**Components:** none
**Flows:** none

**Files:**
- Modify: `scripts/task.js:196-210` — `reason` row in `STRING_FLAGS`
- Modify: `scripts/task.js:1842-1889` — `cmdDown`: `downReason`, `downAt`, card on every stand-down
- Modify: `scripts/record.js:764-789` — `fileClosing`: last stage row ends at `downAt` when there is no land record
- Read: `lib/taskcard.js` — `cardInputs`, `stageRows(data, end)`, `cardMd`, exported at :514; not changed
- Read: `lib/handoff.js` — `dirFor`, `handoffPath(root, data, stage)`
- Read: `scripts/land.js:405-419` — `closingLines`/`fileLines`, the other caller, unchanged
- Test: `tests/down-card.test.js`

**Interfaces:**
- Consumes: `taskcard.stageRows(data, end) → rows[]` (lib/taskcard.js:191), `fileRecords` (scripts/record.js:710)
- Produces: `node scripts/task.js down --session <id> --reason "<字>"` → entry key `downReason` (string, absent when not given); entry key `downAt` (ISO string, set on every stand-down); `fileClosing` called from `cmdDown` on every stand-down

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/down-card.test.js`, replace the header comment (lines 1-5) and the import and helper lines (16, 42-43) with:

In `tests/down-card.test.js`, the header and helpers:

```js
'use strict';
// land-23 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): a task
// stood down at land without task.js land still gets its card, marked
// `land: not recorded`, and land.js clean on such a task writes it too.
// R13 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §3): every
// stand-down writes the card, wherever the task stopped, and writing it again
// later is `unchanged`. R9: `--reason` lands on the entry as downReason.
```

In `tests/down-card.test.js`, the import at line 16:

```js
const { dirFor, handoffPath } = require('../lib/handoff.js');
```

In `tests/down-card.test.js`, the helpers at lines 42-43:

```js
const down = (dir, extra = []) => execFileSync(process.execPath, [TASK, 'down', '--session', MINE, '--root', dir, '--claude-dir', CFG, ...extra],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
const entry = (dir) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
```

2. In `tests/down-card.test.js`, replace the two tests `down with a land record writes no card` (lines 61-66) and `down off land writes no card` (lines 68-72) with:

```js
test('down with a land record writes the card too, and files the land report beside it', () => {
    const { dir, data } = repo({ land: { integration: 'keep', at: new Date(Date.now() - 30e3).toISOString() } });
    const report = handoffPath(dir, data, 'land');
    fs.mkdirSync(path.dirname(report), { recursive: true });
    fs.writeFileSync(report, '# Land\n\nmerged.\n');
    const out = down(dir);
    assert.doesNotMatch(out, /^(land: not recorded|狀態：收尾沒記錄)/m);
    assert.match(out, COMMITTED);
    assert.match(out, new RegExp('^record: docs/records/' + SLUG + '/land\\.md committed$', 'm'));
    const card = fs.readFileSync(path.join(dirFor(dir, data), 'card.md'), 'utf8');
    assert.doesNotMatch(card, /^(land: not recorded|狀態：收尾沒記錄)$/m);
    assert.match(card, /\[land\.md\]\(land\.md\)/);
    assert.equal(fs.readFileSync(path.join(dir, 'docs', 'records', SLUG, 'land.md'), 'utf8'), '# Land\n\nmerged.\n');
});

test('down off land writes the card, and --reason lands on the entry', () => {
    const { dir, data } = repo({ stage: 'build' });
    const out = down(dir, ['--reason', '等使用者回覆']);
    assert.match(out, COMMITTED);
    assert.doesNotMatch(out, /^(land: not recorded|狀態：收尾沒記錄)/m);
    assert.equal(fs.existsSync(path.join(dirFor(dir, data), 'card.md')), true);
    const e = entry(dir);
    assert.equal(e.active, false);
    assert.equal(e.downReason, '等使用者回覆');
    assert.ok(Number.isFinite(Date.parse(e.downAt)), 'downAt is a timestamp');
});

test('down with no --reason writes no downReason key', () => {
    const { dir } = repo({ stage: 'build' });
    down(dir);
    assert.equal(Object.prototype.hasOwnProperty.call(entry(dir), 'downReason'), false);
});

test('the card written again two minutes after down is unchanged', () => {
    const { dir } = repo({ stage: 'build', moves: [['build', Date.now() - 600e3]] });
    assert.match(down(dir), COMMITTED);
    const record = require('../scripts/record.js');
    const real = Date.now;
    let lines;
    Date.now = () => real() + 120e3;
    try {
        lines = record.fileClosing({ root: dir, projectRoot: dir, sessionId: MINE, data: entry(dir) });
    } finally { Date.now = real; }
    assert.ok(lines.some((l) => /\/card\.md unchanged$/.test(l)), lines.join('\n'));
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'docs: ' + SLUG + ' task card');
});
```

3. In `tests/down-card.test.js`, make the two card-header assertions tolerate F2's header line (共用介面 row "tests/down-card.test.js 卡頭斷言"). Line 54 becomes:

```js
    assert.match(card, /^(land: not recorded|狀態：收尾沒記錄)$/m);
```

In `tests/down-card.test.js`, line 84 becomes:

```js
    assert.match(fs.readFileSync(path.join(dirFor(dir, data), 'card.md'), 'utf8'), /^(land: not recorded|狀態：收尾沒記錄)$/m);
```

4. Run them and watch them fail:

```sh
node --test tests/down-card.test.js
```

Expected: the four new tests fail (`record:` missing from down's output, no `downReason`, no `downAt`, the second card `committed`).

5. In `scripts/task.js`, in `STRING_FLAGS` (line 196-210), after the `from: 'from',` row, add:

```js
    // `down --reason "<words>"`: why the task stopped, kept on the entry as downReason (the card's 停下原因).
    reason: 'reason',
```

6. In `scripts/task.js`, in `cmdDown` (lines 1842-1889), replace from `let data = null;` (line 1865) through the closing `}` of `if (unlanded) { … }` (line 1889) with:

```js
    // R9 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §3): the words given to --reason are kept,
    // trimmed; an empty or missing one writes no key, and the card says 沒寫原因.
    const reason = typeof opts.reason === 'string' ? opts.reason.trim() : '';
    let data = null;
    let already = false;
    const wrote = registry.update(root, id, (d) => {
        data = d;
        if (d.active !== true) { already = true; return false; }
        d.active = false;
        if (reason) d.downReason = reason;
        // R13: the card's last stage row runs to here, not to whenever the card is written again.
        d.downAt = new Date().toISOString();
        delete d.preanswer;
        delete d.stopped; delete d.leavingAt; delete d.awayAt; delete d.handoverAt; delete d.gateAnswered;
        return true;
    });
    if (!data) fail('No entry for this session under ' + root);
    if (already) return 'fankeel — already stood down.';
    if (!wrote) fail('Could not write the entry.');
    hideBadge(opts, id, root);

    const lines = ['fankeel — stood down: ' + (data.task || 'untitled')];
    if (unlanded) {
        lines.push('land: not recorded — task.js land never ran, so nothing says the branch was merged or pushed;'
            + ' check git status and git log before you leave');
    }
    // R13: every stand-down writes the card, wherever the task stopped, and files the land.md there is now
    // beside it (record.js fileClosing). land-23's `land: not recorded` mark stays (lib/taskcard.js cardMd). Said, never blocking.
    try {
        const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
        for (const l of require('./record.js').fileClosing({ root, projectRoot, sessionId: id, data })) lines.push(l);
    } catch (e) { lines.push('record: card not written — ' + e.message); }
```

7. In `scripts/record.js`, in `fileClosing` (lines 764-789), replace the comment above the function (lines 764-766) and the line `fs.writeFileSync(card, taskcard.cardMd(taskcard.cardInputs(root, projectRoot, sessionId, data)));` (line 773) so the function opens:

```js
// docs/99-archive/2026-11-12-todo-batch-design.md §4: the card is written beside the handoffs and
// filed with land's report, its answer and context.md, in one commit. `task.js land`, `land.js clean` and
// (R13, docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §3) every `task.js down` run it, so a land
// report written after the first run still lands. Never throws.
function fileClosing({ root, projectRoot, sessionId, data }) {
    try {
        const dir = handoff.dirFor(root, data);
        if (!dir) return ['record: card not written — the record has no task directory.'];
        const card = path.join(dir, 'card.md');
        fs.mkdirSync(dir, { recursive: true });
        const inputs = taskcard.cardInputs(root, projectRoot, sessionId, data);
        // R13: with no land record the last stage row would run to Date.now(), so a card written again a
        // minute later differed and was committed again. After `task.js down` it ends at downAt instead.
        const end = data && !data.land ? Date.parse(data.downAt) : NaN;
        if (Number.isFinite(end)) {
            const fixed = taskcard.stageRows(data, end);
            inputs.rows = inputs.rows.map((r, i) => (fixed[i] ? Object.assign({}, r, { minutes: fixed[i].minutes }) : r));
        }
        fs.writeFileSync(card, taskcard.cardMd(inputs));
```

The rest of the function, from `const files = [handoff.handoffPath(root, data, 'land'), …` (line 774) on, stays as it is.

8. Run them and watch them pass:

```sh
node --test tests/down-card.test.js tests/task-down-land.test.js
```

9. Commit:

```sh
git add tests/down-card.test.js scripts/task.js scripts/record.js
git commit -m "fix: task.js down writes the card every time, --reason, fixed end" -m "Fankeel-Req: R13, R9"
```

## Task 2: foundRefusal reads TODO ids from the task's worktree too

**Covers:** R16
**Components:** none
**Flows:** none

**Files:**
- Modify: `scripts/task.js:1042-1069` — `foundRefusal` reads ids from main and worktree; new `todoRoots` helper above it
- Read: `lib/guard.js` — `worktreeOf(data)` (:212), already imported at scripts/task.js:35
- Read: `lib/plain.js` — `todoIds(root) → { ids, warning }` (:200)
- Read: `tests/todo-found.test.js` — the fixture shape copied here
- Read: `tests/gate-answered.js` — `answerGate(dir, args, session)`
- Test: `tests/found-refusal-worktree.test.js`

**Interfaces:**
- Consumes: `worktreeOf(data) → { path, branch } | null`, `todoIds(root) → { ids: string[], warning: string|null }`, `foundGaps(text, ids)` (scripts/record.js)
- Produces: none — `todoRoots` is internal to scripts/task.js and not exported

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/found-refusal-worktree.test.js`, write:

```js
'use strict';
// R16 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4): a task in
// its own worktree files TODO entries there, so leaving a stage accepts a
// found: item naming an id that exists only in the worktree.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { handoffPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1616-4016-8016-161616161616';
const WT = '.fankeel/worktrees/aaaaaaaa';

function task(dir, args) {
    answerGate(dir, args, A);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--session', A, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function todoTree(dir, id) {
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'),
        '---\nlabel: ' + id.replace(/-\d+$/, '') + '\ntitle: 示範｜已記\nstate: ready\n---\n\n完成條件：示範。\n');
}

// Main holds main-1; the worktree, when made, holds wt-1. The entry names the worktree either way.
function project({ worktree }) {
    const dir = tmp('fankeel-found-wt-');
    todoTree(dir, 'main-1');
    task(dir, ['start', '--task', 'find things', '--route', 'survey,design']);
    if (worktree) todoTree(path.join(dir, ...WT.split('/')), 'wt-1');
    const data = registry.readSession(dir, A);
    data.worktree = { path: WT, branch: 'fk/aaaaaaaa' };
    registry.writeSession(dir, A, data);
    return dir;
}

function report(dir, text) {
    const file = handoffPath(dir, registry.readSession(dir, A), 'survey');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

test('a found: item naming an id filed only in the worktree lets the stage change', () => {
    const dir = project({ worktree: true });
    report(dir, '# Survey\n\nfound:\n- guard misses a path — wt-1\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
    assert.equal(registry.readSession(dir, A).stage, 'design');
});

test('an id in the main checkout still counts when the task has a worktree', () => {
    const dir = project({ worktree: true });
    report(dir, '# Survey\n\nfound:\n- guard misses a path — main-1\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
});

test('an id in neither checkout is refused', () => {
    const dir = project({ worktree: true });
    report(dir, '# Survey\n\nfound:\n- guard misses a path — nowhere-1\n');
    assert.throws(() => task(dir, ['stage', 'design']),
        (e) => /^fankeel — survey not left: 1 found: item names no TODO entry$/m.test(String(e.stdout)));
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});

test('a worktree gone from disk falls back to the main checkout', () => {
    const dir = project({ worktree: false });
    report(dir, '# Survey\n\nfound:\n- guard misses a path — main-1\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
});
```

2. Run it and watch it fail:

```sh
git add tests/found-refusal-worktree.test.js
node --test tests/found-refusal-worktree.test.js
```

Expected: the first test fails with `survey not left: 1 found: item names no TODO entry`; the other three pass already.

3. In `scripts/task.js`, replace `foundRefusal` from its comment (line 1042) through the line `const loose = require('./record.js').foundGaps(text, known.ids);` (line 1062) with:

```js
// R16 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4): where a task's TODO entries can be.
// The project root, and — while the task's worktree is on disk — the same project inside that checkout,
// where todo.js wrote the entries it filed mid-stage. The worktree path is relative to the registry root.
function todoRoots(root, data, projectRoot) {
    const wt = worktreeOf(data);
    if (!wt) return [projectRoot];
    const tree = path.resolve(root, wt.path);
    if (!fs.existsSync(tree)) return [projectRoot];
    const rel = path.relative(root, projectRoot);
    const inside = rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? path.join(tree, rel) : tree;
    return [projectRoot, inside];
}

// todo-10: the stage being left may end its report with a `found:` block —
// problems seen on the way. Each item names the TODO entry it was filed as
// before the stage changes, so nothing seen mid-stage lives only in a report
// (task-20261116T202620 lost five that way). Null when the report has no
// such block, every item names an entry, or there is no report yet.
function foundRefusal(root, data, next) {
    const report = handoffPath(root, data, data.stage);
    if (!report) return null;
    let text = '';
    try { text = fs.readFileSync(report, 'utf8'); } catch (e) {
        if (e && e.code === 'ENOENT') return null;
        throw e;
    }
    const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    const { todoIds } = require('../lib/plain.js');
    const reads = todoRoots(root, data, projectRoot).map((r) => todoIds(r));
    const read = reads.filter((k) => !k.warning);
    // With no readable ids every item would read as unfiled: skip the check, say so.
    if (!read.length) {
        console.error('fankeel — found: items not checked: ' + reads[0].warning);
        return null;
    }
    const known = [...new Set(read.flatMap((k) => k.ids))];
    const loose = require('./record.js').foundGaps(text, known);
```

The rest of `foundRefusal`, from `if (!loose.length) return null;` (line 1063) on, stays as it is.

4. Run it and watch it pass, with the old found-item tests beside it:

```sh
node --test tests/found-refusal-worktree.test.js tests/todo-found.test.js
```

5. Commit:

```sh
git add tests/found-refusal-worktree.test.js scripts/task.js
git commit -m "fix: found: items accept TODO ids filed in the task's worktree" -m "Fankeel-Req: R16"
```

## Coverage

| R | promise | task |
|---|---|---|
| R9 | 卡頭第一行 `狀態：已收尾｜停在 <stage>｜收尾沒記錄` … 停下原因：`task.js down` 新增的 `--reason "<字>"`（目前沒有這個旗標） | Task 1 (the `--reason` flag and `downReason`; the card header is group F2) |
| R13 | `task.js down` 每次都寫卡（不再限定停在 land 站）；寫卡時把當下存在的 land.md 一起收進 records，land 列變連結 | Task 1 |
| R16 | `scripts/task.js` foundRefusal 在任務有 worktree 時讀 worktree 的 TODO 編號 | Task 2 (the land.js half is group G1) |
