---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — H tune Implementation Plan

**Goal:** `tune.js done` stops wiping a nested request's edit and stops printing a false `done`, and the ban table gets fankeel's own task tier, a retro hunk shape and a refusal for a row taken out without a reason.
**Architecture:** `done` takes several ids, checks the union of their blocks against the oldest snapshot, refuses a failing check while a sibling request on the page is still taken, and puts back only what lies outside the allowed blocks. `lib/lenses.js` gains `droppedBans`, which `scripts/suite.js --task` adds to its suppression blocks whenever a range touches `.fankeel/suite.json`; `.fankeel/suite.json` declares `task: [{ dir: ".", run: "node scripts/ban-check.js" }]`, and the retro agent may return one `bans` row as a hunk.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), CommonJS, `node:test`, zero dependencies.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

## Global Constraints

- No dependency is added: `package.json` has no `dependencies` key, and CONTRIBUTING.md:40 counts a new dependency as maintenance that needs an issue.
- `lib/*.js` are pure and never reach into `scripts/` or `hooks/` (CONTRIBUTING.md:20); `scripts/*.js` are thin wrappers over `lib/` (CONTRIBUTING.md:21).
- Every exported name needs an importer, and a new test file is `git add`ed before `tests/source.test.js` can see it (CONTRIBUTING.md:24).
- `lib/` and `scripts/` indent 4 spaces, `'use strict';` first; `tests/ban-check.test.js`, the sibling of the new `tests/ban-task-layer.test.js`, indents 2.
- Tests run under `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js` (`package.json` `scripts.test`); an implementer runs only its own test file, the parent runs `node scripts/suite.js --fast` before committing a group.
- A scratch directory comes from `tests/tmp.js` (`require('./tmp.js')`), never the system temp.
- `tune.js` exit codes stay: `die` exits 2 by default, a rejected `done` exits 1, `wait` with nothing exits 3 (`scripts/tune.js:49-52`, `:496`, `:373`); `tests/tune.test.js:588` matches `changed d;` in a rejection, so the message keeps `the edit changed <touched>; `.
- `.fankeel/suite.json` keeps every tier `{ dir, run }` and no new tier or key that `lib/suite.js` reads (verify-11.md:29, `lib/suite.js:176`, `:194`); `retired` is read only by `lib/lenses.js`.
- `scripts/suite.js --task` refuses a range that changes the task tier (`scripts/suite.js:600-604`): the commit that adds the tier sits outside every task range.
- `scripts/ban-check.js` on fankeel stays under 5 seconds (`tests/ban-check.test.js:138-151`, verify-11 完成條件 5).
- TODO entries close through `record.js write` at land, not by editing the entry files (index, line 41); verify-11 stays open on 完成條件 3 and 6.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Risks

- Once Task 3 lands its task tier, every later `ledger.js complete` in this repository needs a `suite.js --task` record, and that includes the other groups of this patrol building at the same time — Task 3 — Task 3 runs last in the build, after every other group's last `complete`; the notes file says this to the index holder.
- Task 3's `.fankeel/suite.json` commit inside its own range would be refused as a tier change (`scripts/suite.js:600-604`) — Task 3 — its step 3 commits that file alone, and the build loop records the task's BASE after that commit.
- `keepBlocks` copies the range walk in `lib/tune.js:45-59` (`rangeAt`), which lib/tune.js does not export and no group owns — Task 1 — the implementer diffs its `closeOf` against `lib/tune.js:45-59` before writing it.
- The `before.html` snapshots of two requests taken in the same millisecond tie on `mtimeMs` — Task 1 — the reduce keeps the first id given, and the snapshots are identical when no edit came between the two takes.
- `agents/fankeel-mockup.md:127-148`, `skills/fankeel-build/SKILL.md:510` and `skills/fankeel-design/SKILL.md:203` describe `done <id>`, which still works; the several-ids form is not in them and none is owned here — Task 1 — noted for the index holder in the notes file.

## Task 1: tune done settles several ids and puts back only what lies outside

**Files:**
- Modify: `scripts/tune.js` — `done(ids)` over the union of blocks; `settle` gains a `then`; new `settleAll`, `rangesOf`, `closeOf`, `keepBlocks`; `main` passes every id; header and usage name `done <id> [<id>...]`
- Read: `lib/tune.js` — `outside`, `diffLines`, `statusOf`, `queueState` as they are; `rangeAt` at `:45-59`, copied as `closeOf`
- Read: `tests/tune.test.js` — `:116-130` the queue layout a test writes directly, `:170-174` and `:586-589` the rejections that must still pass
- Test: `tests/tune-done-block.test.js`

**Interfaces:**
- Consumes: `outside(before, after, names) → { ok, touched }`, `diffLines(a, b) → string`, `statusOf(row, now) → string`, `queueState(text) → row[]` from `lib/tune.js`.
- Produces: `node scripts/tune.js done <id> [<id>...]` — one `tune: <id> done — <message>` line per id on stdout, exit 0; or one `tune: <id> rejected — <message>` line per id on stderr, exit 1; or, settling nothing, `tune: <ids> not settled — …` or `tune: nothing changed on <file> …` on stderr, exit 1.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/tune-done-block.test.js`, the whole file:

```js
'use strict';
// tune-11 (docs/90-agent/todo/tune-11.md): two taken requests whose blocks
// nest (m-ask-foot inside m-ask) and one edit for both. `done` takes several
// ids and checks the union of their blocks; a failing done is refused, page
// untouched, while another request on the page is still taken; a rejection
// puts back only what lies outside the allowed blocks; a page with nothing
// changed since wait is never reported done.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { queueState } = require('../lib/tune.js');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');
const PAGE = [
    '<!DOCTYPE html><html><body>',
    '<section data-block="m-ask">',
    '<div data-block="m-ask-report"><p>report</p></div>',
    '<div data-block="m-ask-q1"><p>q1</p></div>',
    '<div data-block="m-ask-foot"><p>foot</p></div>',
    '</section>',
    '<aside data-block="side"><p>side</p></aside>',
    '</body></html>',
    '',
].join('\n');

const stateOf = (cwd) => path.join(cwd, '.fankeel', 'build', 'tune');

// A scratch cwd holding site/page.html and, per [id, block], the queued and
// taken rows and the before-snapshot `tune.js wait` leaves (scripts/tune.js
// header), so no server has to run.
function scene(reqs) {
    const cwd = tmp('fankeel-tune-done-');
    fs.mkdirSync(path.join(cwd, 'site'));
    const file = path.join(cwd, 'site', 'page.html');
    fs.writeFileSync(file, PAGE);
    fs.mkdirSync(stateOf(cwd), { recursive: true });
    const at = new Date().toISOString();
    const rows = [];
    for (const [id, block] of reqs) {
        rows.push({ at, id, status: 'queued', page: 'page.html', file, block, note: 'x' });
        rows.push({ at, id, status: 'taken' });
        fs.copyFileSync(file, path.join(stateOf(cwd), id + '.before.html'));
    }
    fs.writeFileSync(path.join(stateOf(cwd), 'queue.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    return { cwd, file };
}

const done = (cwd, ...ids) => spawnSync(process.execPath, [CLI, 'done', ...ids], { cwd, encoding: 'utf8' });
const states = (cwd) => Object.fromEntries(queueState(fs.readFileSync(path.join(stateOf(cwd), 'queue.jsonl'), 'utf8')).map((r) => [r.id, r.status]));
const EDITED = PAGE.replace('<p>q1</p>', '<p>Q1</p>').replace('<p>foot</p>', '<p>FOOT</p>');

test('tune-11: two nested taken requests, one edit, one done settles both and the page keeps the edit', () => {
    const { cwd, file } = scene([['r-0091', 'm-ask-foot'], ['r-0092', 'm-ask']]);
    fs.writeFileSync(file, EDITED);
    const r = done(cwd, 'r-0091', 'r-0092');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'tune: r-0091 done — only m-ask-foot, m-ask changed\ntune: r-0092 done — only m-ask-foot, m-ask changed\n');
    assert.equal(fs.readFileSync(file, 'utf8'), EDITED);
    assert.deepEqual(states(cwd), { 'r-0091': 'done', 'r-0092': 'done' });
});

test('tune-11: done on one of them alone is refused while the other is taken, and the page is not put back', () => {
    const { cwd, file } = scene([['r-0091', 'm-ask-foot'], ['r-0092', 'm-ask']]);
    fs.writeFileSync(file, EDITED);
    const r = done(cwd, 'r-0091');
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^tune: r-0091 not settled — the edit reaches m-ask-q1, and r-0092 on .+ is still taken; run `tune\.js done r-0091 r-0092`/);
    assert.equal(fs.readFileSync(file, 'utf8'), EDITED, 'the page was put back');
    assert.deepEqual(states(cwd), { 'r-0091': 'taken', 'r-0092': 'taken' });
});

test('tune-11: once the outer request is done, the inner one alone counts its edit as checked', () => {
    const { cwd, file } = scene([['r-0091', 'm-ask-foot'], ['r-0092', 'm-ask']]);
    fs.writeFileSync(file, EDITED);
    const outer = done(cwd, 'r-0092');
    assert.equal(outer.status, 0, outer.stderr);
    const inner = done(cwd, 'r-0091');
    assert.equal(inner.status, 0, inner.stderr);
    assert.match(inner.stdout, /^tune: r-0091 done — only m-ask-foot, m-ask changed$/m);
    assert.equal(fs.readFileSync(file, 'utf8'), EDITED);
});

test('tune-11: a page unchanged since wait is not reported done, and the request stays taken', () => {
    const { cwd } = scene([['r-0001', 'm-ask-q1']]);
    const r = done(cwd, 'r-0001');
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /^tune: nothing changed on .+page\.html since r-0001 was taken/);
    assert.deepEqual(states(cwd), { 'r-0001': 'taken' });
});

test('tune-11: a rejection puts back only the block outside, and the edit inside stands', () => {
    const { cwd, file } = scene([['r-0001', 'm-ask-q1']]);
    fs.writeFileSync(file, EDITED.replace('<p>side</p>', '<p>SIDE</p>'));
    const r = done(cwd, 'r-0001');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^tune: r-0001 rejected — the edit changed m-ask-foot, side; only that is back as it was; the edit inside m-ask-q1 stands$/m);
    assert.equal(fs.readFileSync(file, 'utf8'), PAGE.replace('<p>q1</p>', '<p>Q1</p>'));
    assert.deepEqual(states(cwd), { 'r-0001': 'rejected' });
    assert.match(fs.readFileSync(path.join(stateOf(cwd), 'r-0001.diff.txt'), 'utf8'), /\+ .*SIDE/);
});

test('tune-11: markup outside every block is put back too, the edit inside stands', () => {
    const { cwd, file } = scene([['r-0001', 'm-ask-q1']]);
    fs.writeFileSync(file, PAGE.replace('<p>q1</p>', '<p>Q1</p>').replace('</aside>', '</aside><p>stray</p>'));
    const r = done(cwd, 'r-0001');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /the edit changed \(區塊外\); only that is back as it was/);
    assert.equal(fs.readFileSync(file, 'utf8'), PAGE.replace('<p>q1</p>', '<p>Q1</p>'));
});

test('ids on two pages are refused before anything is read', () => {
    const { cwd, file } = scene([['r-0001', 'm-ask-q1']]);
    const other = path.join(cwd, 'site', 'other.html');
    fs.writeFileSync(other, PAGE);
    const at = new Date().toISOString();
    fs.appendFileSync(path.join(stateOf(cwd), 'queue.jsonl'), JSON.stringify({ at, id: 'r-0002', status: 'queued', page: 'other.html', file: other, block: 'side', note: 'x' }) + '\n' + JSON.stringify({ at, id: 'r-0002', status: 'taken' }) + '\n');
    fs.copyFileSync(other, path.join(stateOf(cwd), 'r-0002.before.html'));
    fs.writeFileSync(file, EDITED);
    const r = done(cwd, 'r-0001', 'r-0002');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /^tune: r-0002 edits another page than r-0001 — settle each page with its own done/);
    assert.deepEqual(states(cwd), { 'r-0001': 'taken', 'r-0002': 'taken' });
});
```

2. Run it and watch it fail.

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/tune-done-block.test.js
```

Expected: the first test fails — `done` reads only `r-0091` and prints one rejection.

3. Write the implementation.

In `scripts/tune.js`, in the header comment, replace the line for `done` with:

```js
//   node scripts/tune.js done <id> [<id>...]           check the edit stayed in the union of their blocks; tell the page
```

In `scripts/tune.js`, replace `settle` (`:483-498`) with this `settle`, which takes a `then`, and add `settleAll` after it:

```js
// The one ending both modes share: the queue line, the page's event, and the
// line on stdout or stderr. With `then`, it runs once the line is out and the
// caller decides the exit; without, a rejection exits 1.
function settle(r, ok, touched, message, then) {
    const type = ok ? 'done' : 'rejected';
    append({ id: r.id, status: type, touched });
    const event = ok ? { type, id: r.id, block: r.block, selector: r.selector || '' } : { type, id: r.id, block: r.block, touched, selector: r.selector || '' };
    if (r.blocks) event.blocks = r.blocks;
    notify(event, () => {
        if (ok) process.stdout.write('tune: ' + r.id + ' done — ' + message + '\n');
        else process.stderr.write('tune: ' + r.id + ' rejected — ' + message + '\n');
        if (then) return then();
        if (!ok) process.exit(1);
    });
}

// Every request of one `done`, in the order given, each with its own line and
// event; the last one decides the exit.
function settleAll(rs, ok, touched, message) {
    const step = (i) => settle(rs[i], ok, touched, message, i + 1 < rs.length ? () => step(i + 1) : undefined);
    step(0);
}
```

In `scripts/tune.js`, replace `done` (`:500-515`) with:

```js
// Every [start, end) of an element carrying data-block="<name>", in document
// order, null for one that never closes — lib/tune.js's blockRanges, which it
// does not export.
function rangesOf(html, name) {
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('data-block\\s*=\\s*["\']' + esc + '["\']', 'g');
    return [...html.matchAll(re)].map((m) => closeOf(html, m.index));
}

// From the `<` before `at` to just past its matching close tag, counting
// nested tags of the same name: lib/tune.js:45-59 (rangeAt) as it is.
function closeOf(html, at) {
    const start = html.lastIndexOf('<', at);
    const tag = /^<([A-Za-z][\w-]*)/.exec(html.slice(start));
    if (!tag) return null;
    const re = new RegExp('<(/?)' + tag[1] + '\\b[^>]*>', 'gi');
    re.lastIndex = start;
    let depth = 0;
    let m;
    while ((m = re.exec(html))) {
        if (!m[1] && m[0].endsWith('/>')) continue;
        depth += m[1] ? -1 : 1;
        if (depth === 0) return [start, re.lastIndex];
    }
    return null;
}

// tune-11: `before` with each allowed block's text taken from `after`, copy
// for copy, so the edit inside the blocks stands and everything else is put
// back. A block nested in another allowed one goes with its outer block.
// null when a block is missing or unclosed, or has a different number of
// copies on the two sides — the caller puts the whole page back then.
function keepBlocks(before, after, names) {
    const pairs = new Map();
    for (const n of names) {
        const a = rangesOf(before, n);
        const b = rangesOf(after, n);
        if (!a.length || a.length !== b.length || a.some((r) => !r) || b.some((r) => !r)) return null;
        a.forEach((r, i) => pairs.set(r[0] + ':' + r[1], { at: r, text: after.slice(b[i][0], b[i][1]) }));
    }
    const all = [...pairs.values()];
    const inside = (p, q) => q !== p && q.at[0] <= p.at[0] && p.at[1] <= q.at[1];
    const top = all.filter((p) => !all.some((q) => inside(p, q))).sort((x, y) => y.at[0] - x.at[0]);
    let out = before;
    for (const p of top) out = out.slice(0, p.at[0]) + p.text + out.slice(p.at[1]);
    return outside(before, out, names).ok ? out : null;
}

// tune-11: one or more taken requests on one page, checked together against
// the oldest of their snapshots. The allowed blocks are theirs plus those of
// any request on the page settled done since the first of them was taken —
// that edit was checked already. A failing check is refused, nothing
// settled, while another request on the page is still taken; otherwise only
// what lies outside the allowed blocks is put back. A page unchanged since
// the snapshot settles nothing either: there is no edit to call done.
function done(ids) {
    const all = requests();
    const rs = [...new Set(ids)].map((id) => {
        const r = all.find((x) => x.id === id);
        if (!r) die('no request ' + id);
        if (r.status !== 'taken') die(id + ' is ' + r.status + ', not taken — run `tune.js wait` first');
        return r;
    });
    const live = liveOf();
    if (live) {
        if (rs.length > 1) die('live mode settles one request at a time, not ' + rs.map((r) => r.id).join(' '));
        return doneLive(rs[0], live);
    }
    const file = rs[0].file;
    const onPage = (x) => Boolean(x.file) && path.resolve(x.file) === path.resolve(file);
    const odd = rs.filter((r) => !onPage(r));
    if (odd.length) die(odd.map((r) => r.id).join(', ') + (odd.length === 1 ? ' edits' : ' edit') + ' another page than ' + rs[0].id + ' — settle each page with its own done');
    const snaps = rs.map((r) => path.join(STATE, r.id + '.before.html'));
    const first = snaps.reduce((a, b) => (fs.statSync(b).mtimeMs < fs.statSync(a).mtimeMs ? b : a));
    const before = fs.readFileSync(first, 'utf8');
    const after = fs.readFileSync(file, 'utf8');
    if (before === after) die('nothing changed on ' + file + ' since ' + rs.map((r) => r.id).join(', ') + ' was taken — edit the page, or `tune.js drop` the request', 1);
    const since = Math.min(...rs.map((r) => Date.parse(r.at)).filter(Number.isFinite));
    const checked = all.filter((x) => !rs.includes(x) && x.status === 'done' && onPage(x) && Date.parse(x.at) >= since);
    const own = [...new Set(rs.flatMap((r) => r.blocks || [r.block]))];
    const blocks = [...new Set(own.concat(checked.flatMap((x) => x.blocks || [x.block])))];
    const verdict = outside(before, after, blocks);
    if (verdict.ok) return settleAll(rs, true, [], 'only ' + blocks.join(', ') + ' changed');
    const open = all.filter((x) => !rs.includes(x) && statusOf(x, Date.now()) === 'taken' && onPage(x));
    if (open.length) {
        die(rs.map((r) => r.id).join(' ') + ' not settled — the edit reaches ' + verdict.touched.join(', ') + ', and ' + open.map((x) => x.id).join(', ')
            + ' on ' + file + ' is still taken; run `tune.js done ' + rs.concat(open).map((x) => x.id).join(' ') + '` to check them together', 1);
    }
    for (const r of rs) fs.writeFileSync(path.join(STATE, r.id + '.diff.txt'), diffLines(before, after));
    const kept = keepBlocks(before, after, blocks);
    fs.writeFileSync(file, kept === null ? before : kept);
    const back = kept === null || kept === before ? file + ' is back as it was' : 'only that is back as it was; the edit inside ' + own.join(', ') + ' stands';
    return settleAll(rs, false, verdict.touched, 'the edit changed ' + verdict.touched.join(', ') + '; ' + back);
}
```

In `scripts/tune.js`, in `main()`, replace the `done` line and the usage line with:

```js
    if (cmd === 'done' && arg) return done(positionals.slice(1));
    if (cmd === 'drop' && arg) return drop(arg);
    return die('usage: tune.js serve <dir> [--port N] [--src <file,...> --rebuild "<cmd>"] | serve --proxy <url> --src <file,...> [--rebuild "<cmd>"] [--port N] | wait [--timeout S] | done <id> [<id>...] | drop <id>');
```

4. Run it and watch it pass, then the existing tune file it must keep green.

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/tune-done-block.test.js tests/tune.test.js
```

Expected: all pass; `tests/tune.test.js:174` still finds the page equal to `PAGE`, since nothing inside `now` changed and `kept` equals `before`.

5. Commit.

```
git add scripts/tune.js tests/tune-done-block.test.js
git commit -m "fix: tune done checks several ids together and puts back only what lies outside (tune-11)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: a row out of the ban table is blocked without a reason

**Files:**
- Modify: `lib/lenses.js` — `droppedBans(beforeText, afterText)` beside `isCheckConfig`, exported; the kind table at `:100-115` gains `ban-row`
- Modify: `scripts/suite.js` — `taskCheck` adds `droppedBans`'s hits to `sup` when the range touches `.fankeel/suite.json`
- Read: `lib/suite.js` — `checkTask` (`:504-520`): a non-empty `suppressions.block` makes `ok` false
- Read: `scripts/ban-check.js` — the row shape `{ pattern, allow, instead, incident }` `readTable` reads (`:28-62`); it reads `bans` only, so `retired` is ignored there
- Read: `tests/ban-check.test.js` — the scratch-repository helper at `:38-60` this test copies
- Test: `tests/ban-task-layer.test.js`

**Interfaces:**
- Consumes: `suite.checkTask(tree, entries, { …, suppressions })` and `gitOut(dir, args) → string | null` as they are.
- Produces: `droppedBans(beforeText: string | null, afterText: string | null) → { block: { file, line: 0, kind: 'ban-row', rule: <pattern>, reason: null }[], list: { file, line: 0, kind: 'named', rule: <pattern>, reason: string }[] }` from `lib/lenses.js`; the `.fankeel/suite.json` key `retired: [{ pattern: string, reason: string }]`; the `suite.js --task` line `block .fankeel/suite.json:0 ban-row <pattern> — -`, or `list .fankeel/suite.json:0 <pattern> — <reason>`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/ban-task-layer.test.js`, the whole file as this task leaves it:

```js
'use strict';
// verify-11 (docs/90-agent/todo/verify-11.md 要做 2-4; judgement
// 2026-11-25-slop-four-slogans §7): a range that takes a row out of `bans` in
// .fankeel/suite.json is blocked by scripts/suite.js --task unless the same
// file says why under `retired` — whether or not the task names the file,
// since naming it only lifts lib/lenses.js's `config` grade (verify-11.md:22).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-bantier-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;
delete process.env.FANKEEL_TASK_TIMEOUT_MS;

const REPO = path.resolve(__dirname, '..');
const BAN = path.join(REPO, 'scripts', 'ban-check.js');
const suiteCli = require('../scripts/suite.js');
const { droppedBans } = require('../lib/lenses.js');

const ROWS = [
  { pattern: 'writeSession(', allow: ['lib/registry.js'], instead: 'registry.update', incident: 'nine bypasses of the lock' },
  { pattern: 'renameSync(', allow: ['lib/registry.js'], instead: 'registry.writeAtomic', incident: '8f74caabf' },
];
const RUN = 'node "' + BAN.replace(/\\/g, '/') + '"';
const TIER = [{ dir: '.', run: RUN }];
const WHY = 'every call moved into writeAtomic';
const conf = (more) => JSON.stringify(Object.assign({ bans: ROWS }, more), null, 2) + '\n';
const FILE = '.fankeel/suite.json';

test('droppedBans: a row gone from bans is a ban-row block; one retired with a reason is listed', () => {
  const before = conf();
  assert.deepEqual(droppedBans(before, before), { block: [], list: [] });
  assert.deepEqual(droppedBans(before, conf({ bans: ROWS.slice(0, 1) })),
    { block: [{ file: FILE, line: 0, kind: 'ban-row', rule: 'renameSync(', reason: null }], list: [] });
  const why = conf({ bans: ROWS.slice(0, 1), retired: [{ pattern: 'renameSync(', reason: WHY }] });
  assert.deepEqual(droppedBans(before, why),
    { block: [], list: [{ file: FILE, line: 0, kind: 'named', rule: 'renameSync(', reason: WHY }] });
  const blank = conf({ bans: ROWS.slice(0, 1), retired: [{ pattern: 'renameSync(', reason: '  ' }] });
  assert.deepEqual(droppedBans(before, blank).block.map((h) => h.rule), ['renameSync(']);
});

test('droppedBans: no file before drops nothing; a file deleted or not parsing after drops every row', () => {
  assert.deepEqual(droppedBans(null, conf()), { block: [], list: [] });
  assert.deepEqual(droppedBans(conf(), null).block.map((h) => h.rule), ['writeSession(', 'renameSync(']);
  assert.deepEqual(droppedBans(conf(), '{ nope').block.map((h) => h.rule), ['writeSession(', 'renameSync(']);
});

const PLAN = [
  '# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
  '## Task 1: one', '', '**Files:**', '- Modify: `.fankeel/suite.json`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '**Dispatch:** implementer, sonnet', '',
].join('\n');
const LIB = 'fs.renameSync(t, f);\nfunction writeSession(r, i, d) {}\n';

// A scratch repository with the table, the task tier and a plan whose Task 1
// names .fankeel/suite.json, committed; only the paths written are staged.
function repo() {
  const dir = tmp('fankeel-bantier-');
  const g = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  g('init', '-q', '-b', 'main');
  g('config', 'user.name', 't');
  g('config', 'user.email', 't@t');
  g('config', 'commit.gpgsign', 'false');
  const commit = (map, msg) => {
    for (const [f, body] of Object.entries(map)) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, f), body);
    }
    g('add', '--', ...Object.keys(map));
    g('commit', '-q', '--no-verify', '-m', msg);
    return g('rev-parse', 'HEAD');
  };
  const base = commit({ 'lib/registry.js': LIB, [FILE]: conf({ task: TIER }), 'docs/p.md': PLAN }, 'base');
  return { dir, base, commit };
}

const suite = (r, ...more) => suiteCli.main([...more, '--plan', 'docs/p.md', '--root', r.dir]);

test('a range that drops a bans row is task-check: red, though the task names .fankeel/suite.json', () => {
  const r = repo();
  assert.equal(suite(r, '--task-baseline').ok, true);
  const sha = r.commit({ [FILE]: conf({ bans: ROWS.slice(0, 1), task: TIER }) }, 'drop a row');
  const got = suite(r, '--task', r.base + '..' + sha, '--n', '1');
  assert.equal(got.ok, false, got.text);
  assert.match(got.text, /^block \.fankeel\/suite\.json:0 ban-row renameSync\( — -$/m);
  assert.match(got.text, /^task-check: red$/m);
});

test('the same drop with its reason under retired passes, and the reason is listed', () => {
  const r = repo();
  assert.equal(suite(r, '--task-baseline').ok, true);
  const sha = r.commit({ [FILE]: conf({ bans: ROWS.slice(0, 1), retired: [{ pattern: 'renameSync(', reason: WHY }], task: TIER }) }, 'retire a row');
  const got = suite(r, '--task', r.base + '..' + sha, '--n', '1');
  assert.equal(got.ok, true, got.text);
  assert.match(got.text, new RegExp('^list \\.fankeel/suite\\.json:0 renameSync\\( — ' + WHY + '$', 'm'));
  assert.match(got.text, /^task-check: pass$/m);
});
```

2. Run it and watch it fail.

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ban-task-layer.test.js
```

Expected: every test fails — `droppedBans` is not a function.

3. Write the implementation.

In `lib/lenses.js`, in the kind table of the comment at `:104-115`, after the `config` row, add:

```js
//   ban-row    yes       a row gone from `bans` in .fankeel/suite.json that
//                        `retired` gives no reason for — whether or not the
//                        task names the file (droppedBans; suite.js --task)
```

In `lib/lenses.js`, after `isCheckConfig` (`:240-242`), add:

```js
// verify-11.md:22: `bans` in .fankeel/suite.json is scripts/ban-check.js's
// table, and a row taken out of it is a check switched off. droppedBans reads
// the file's text at a range's two ends: a pattern in `bans` before and not
// after is a `ban-row` block, unless the after side carries { pattern, reason }
// for it under `retired` with a reason that is not blank — then it is listed
// as `named`, reason and all. No file before has no rows to drop; a file
// deleted, or not parsing, after has kept none. A row whose `allow` grew is
// graded only as `config`, by suppressionsFor.
function droppedBans(beforeText, afterText) {
    const read = (text) => {
        if (typeof text !== 'string') return null;
        try {
            const raw = JSON.parse(text);
            return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        } catch (e) {
            return {};
        }
    };
    const rows = (raw, key) => (Array.isArray(raw[key]) ? raw[key].filter((r) => r && typeof r.pattern === 'string' && r.pattern) : []);
    const out = { block: [], list: [] };
    const was = read(beforeText);
    if (!was) return out;
    const now = read(afterText) || {};
    const kept = new Set(rows(now, 'bans').map((r) => r.pattern));
    const why = new Map(rows(now, 'retired').filter((r) => typeof r.reason === 'string' && r.reason.trim()).map((r) => [r.pattern, r.reason.trim()]));
    for (const r of rows(was, 'bans')) {
        if (kept.has(r.pattern)) continue;
        if (why.has(r.pattern)) out.list.push({ file: SUITE_FILE, line: 0, kind: 'named', rule: r.pattern, reason: why.get(r.pattern) });
        else out.block.push({ file: SUITE_FILE, line: 0, kind: 'ban-row', rule: r.pattern, reason: null });
    }
    return out;
}
```

In `lib/lenses.js`, replace the `module.exports` line with:

```js
module.exports = { lensesFor, addedLines, callersOf, blastFor, suppressionsFor, suppressionLines, droppedBans };
```

In `scripts/suite.js`, replace the `lib/lenses.js` require line (`:102`) with:

```js
const { suppressionsFor, droppedBans } = require('../lib/lenses.js');
```

In `scripts/suite.js`, in `taskCheck`, right after `const sup = suppressionsFor(diff, { named });` (`:608`), add:

```js
    // verify-11.md:22: a row out of the bans table is a block unless the file
    // says why under `retired`, whether or not the task names the file.
    if (files.includes(SUITE_JSON)) {
        const gone = droppedBans(gitOut(s.tree, ['show', from + ':' + SUITE_JSON]), gitOut(s.tree, ['show', sha + ':' + SUITE_JSON]));
        sup.block.push(...gone.block);
        sup.list.push(...gone.list);
    }
```

4. Run it and watch it pass, with the ban-check file beside it.

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ban-task-layer.test.js tests/ban-check.test.js
```

Expected: all pass.

5. Commit.

```
git add lib/lenses.js scripts/suite.js tests/ban-task-layer.test.js
git commit -m "feat: suite.js --task blocks a ban row taken out without a reason (verify-11)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: fankeel's own task tier, and the retro may propose a ban row

**Files:**
- Modify: `.fankeel/suite.json` — `task: [{ "dir": ".", "run": "node scripts/ban-check.js" }]`
- Modify: `agents/fankeel-retro.md` — `## Job`: a code-writing correction may be one `bans` row; `## Refuse`: never a hunk that takes a row out or widens its `allow`; `last_verified` 2026-11-26
- Read: `lib/suite.js` — `declared(tree)` (`:178-208`), which reads the new tier
- Read: `scripts/ban-check.js` — `readTable(root, file)` (`:30-62`), and the four fields it refuses a row without
- Read: `tests/agents.test.js` — `:460-488`, the retro sentences that must stay
- Read: `scripts/suite.js` — `--task-baseline` and `--task`, run as they are after Task 2; `:600-604`, the tier-change refusal
- Test: `tests/ban-task-layer.test.js`

**Interfaces:**
- Consumes: `retired: [{ pattern, reason }]` from Task 2, named in the retro's text; `suite.declared(tree) → { task: { dir, run }[] , … }` and `readTable(root, null) → { rows }` as they are.
- Produces: `.fankeel/suite.json` `task: [{ dir: '.', run: 'node scripts/ban-check.js' }]` — from this commit on, every `ledger.js complete` in this repository needs a `suite.js --task` record.

**Dispatch:** in-session — the `.fankeel/suite.json` commit has to land alone before this task's BASE (`scripts/suite.js:600-604` refuses a range that changes the task tier), and it switches the task check on for every plan building in this tree, so the session holding the ledger and the build order makes it.

1. Write the failing test.

In `tests/ban-task-layer.test.js`, add after the line that requires `droppedBans`:

```js
const suiteLib = require('../lib/suite.js');
const ban = require('../scripts/ban-check.js');
```

In `tests/ban-task-layer.test.js`, at the end, add:

```js
test('verify-11 要做 2: fankeel declares its task tier, one entry that runs the ban table', () => {
  assert.deepEqual(suiteLib.declared(REPO).task, [{ dir: '.', run: 'node scripts/ban-check.js' }]);
  assert.ok(ban.readTable(REPO, null).rows.length >= 2);
});

test('verify-11 要做 3: the retro may return one bans row as a hunk, and never one that takes a row out', () => {
  const text = fs.readFileSync(path.join(REPO, 'agents', 'fankeel-retro.md'), 'utf8').replace(/\s+/g, ' ');
  const job = text.slice(text.indexOf('## Job'), text.indexOf('## Facets'));
  const refuse = text.slice(text.indexOf('## Refuse'));
  assert.match(job, /is a hunk on the project's `\.fankeel\/suite\.json` adding one row to its `bans` array/);
  assert.match(job, /`pattern`[^.]*`allow`[^.]*`instead`[^.]*`incident`/);
  assert.match(refuse, /Never return a hunk that takes a row out of `bans` or widens its `allow`/);
});
```

2. Run it and watch it fail.

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ban-task-layer.test.js
```

Expected: the two new tests fail — `declared(REPO).task` is `[]`, and the retro has no such sentence.

3. Write the tier, and commit it alone.

In `.fankeel/suite.json`, the whole file:

```json
{
  "nightly": [
    { "dir": ".", "run": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/nightly/drift-check.js tests/nightly/ab-build-verify-run.js" }
  ],
  "docs": [
    { "dir": ".", "run": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/sources-doc.test.js" }
  ],
  "task": [
    { "dir": ".", "run": "node scripts/ban-check.js" }
  ],
  "bans": [
    {
      "pattern": "writeSession(",
      "allow": ["lib/registry.js", "lib/migrate-pack.js", "tests/"],
      "instead": "registry.update(root, id, change) or registry.replace(root, id, data), which take the session lock (lib/registry.js:481, :503)",
      "incident": "scripts/task.js wrote session records through writeSession nine times, outside the advisory lock (lib/registry.js:409-414)"
    },
    {
      "pattern": "renameSync(",
      "allow": ["lib/registry.js", "tests/"],
      "instead": "registry.writeAtomic(file, contents) (lib/registry.js:359), which retries EPERM and EBUSY and removes its temp file",
      "incident": "8f74caabf folded five hand-rolled atomic writes into registry.writeAtomic; 11 more in 9 files are held to no more"
    }
  ]
}
```

Commit it on its own, then let the build loop record this task's BASE after this commit and take this plan's baseline:

```
git add .fankeel/suite.json
git commit -m "chore: fankeel's task tier runs scripts/ban-check.js (verify-11)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
node scripts/suite.js --task-baseline --plan docs/90-agent/plans/2026-11-26-todo-patrol-h-tune.md
```

Expected: `baseline .: node scripts/ban-check.js — exit 1, <n> lines, <ms> ms` — `renameSync(` is red from the start — then `task-check baseline: 1 entries at <sha>`.

4. Write the retro's sentences.

In `agents/fankeel-retro.md`, in the frontmatter, replace `last_verified: 2026-11-15` with:

```md
last_verified: 2026-11-26
```

In `agents/fankeel-retro.md`, in `## Job`, replace the sentence `A candidate that needs code — a hook, a script, `lib/` — is not a hunk; it is one `backlog:` line.` with:

```md
A candidate that needs code — a hook, a script, `lib/` — is not a hunk; it is one `backlog:` line.
One kind is a hunk all the same: a `correction` or `broken rule` about a literal
way of writing code — a call, a name, a string one line can be matched on —
is a hunk on the project's `.fankeel/suite.json` adding one row to its `bans` array,
which `scripts/ban-check.js` runs as the task tier. The row carries all four
fields — `pattern` the literal text, `allow` the paths it stays legal in,
`instead` what to write, `incident` the turn or commit where it went wrong —
and the script refuses a row missing `instead` or `incident`.
```

In `agents/fankeel-retro.md`, in `## Refuse`, after the bullet `- Never propose cutting a rule because this session did not use it.`, add:

```md
- Never return a hunk that takes a row out of `bans` or widens its `allow`:
  a row leaves only with its reason under `retired`, by the user's hand.
```

5. Run it and watch it pass, with the agent file's own tests.

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/ban-task-layer.test.js tests/agents.test.js tests/retro-facets.test.js tests/nightly-tier.test.js tests/suite-docs-tier.test.js
```

Expected: all pass.

6. Commit, then run the task check on this task's range.

```
git add agents/fankeel-retro.md tests/ban-task-layer.test.js
git commit -m "feat: the retro may propose a bans row, never take one out (verify-11)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
node scripts/suite.js --task <BASE>..<HEAD> --n 3 --plan docs/90-agent/plans/2026-11-26-todo-patrol-h-tune.md
```

Expected: `held .: node scripts/ban-check.js — exit 1, <n> lines (base <n>)`, `起點就紅：.: node scripts/ban-check.js、<n> 行`, `task-check: pass` — the first real task check fankeel has run on itself.

## Coverage

| promise | task |
|---|---|
| tune-11 「tune done｜巢狀請求整頁回滾」: when `done` fails validation, `scripts/tune.js:508-511` writes only the failing block back to `before`, not the whole page, and `done` takes several ids. | Task 1 |
| verify-11 「禁用寫法表｜自己先開 task 層」: only the three open items — a task layer in `.fankeel/suite.json` (`{dir, run}`) | Task 3 |
| verify-11: the retro agent taking the bans table as a diff target (`agents/fankeel-retro.md`) | Task 3 |
| verify-11: `lib/lenses.js`/`scripts/suite.js` refusing an edit to the table that removes a row without a reason | Task 2 |
| verify-11: The entry stays open on its two event conditions (the next 10 build tasks, the 30-day review). | struck — event conditions, no code; the entry stays open at land (index, line 41) |
| every closed entry names its commit | struck — `todo-check.js` at land, no group |
