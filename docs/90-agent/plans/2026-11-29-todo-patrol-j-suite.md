---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 J suite Implementation Plan

**Goal:** turn the task-tier ban-check green by judging each of the 11 `renameSync(` calls in the ban table itself (suite-13), and make the land-test-gaps record's 落地了沒 column a claim a test holds to the code (suite-12).
**Architecture:** `scripts/ban-check.js` learns a second kind of `allow` entry, `{ path, max, why }`: at most `max` matching lines in that one file, with the reason written beside it; past `max`, every line of that file is reported, so a new call in an allowed file is still red. `.fankeel/suite.json` then lists the nine files with a reason each. The record's four open cells are rewritten to what the code holds today, and `tests/land-gaps.test.js` reads that table and fails when a cell and the code disagree.
**Tech Stack:** Node >=22.13 (package.json:8), `node:test`, CommonJS, zero dependencies.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- `'use strict';` CommonJS everywhere; `scripts/ban-check.js` stays zero-dependency so any project can run it as a task-tier entry (scripts/ban-check.js:7-9).
- scripts/ and lib/ indent 4 spaces; tests/ indent 2 spaces (tests/ban-check.test.js).
- ban-check prints one line per hit and nothing else: the task tier judges by line count (scripts/ban-check.js:9-10, lib/suite.js:483-488 `verdictOf`). Exit 0 no hit, 1 any hit, 2 table or argument wrong.
- A row with no `instead` or no `incident` is refused, exit 2 (scripts/ban-check.js:28-29; tests/ban-check.test.js:84-98).
- `.fankeel/suite.json` is check config graded by `suppressionsFor` (lib/lenses.js:247-278): a range touching it is a `config` block unless the task names `.fankeel/suite.json` (tests/ban-check.test.js:130-135). Task 2 names it under `Modify:`. No `bans` row's `pattern` may disappear.
- Temp dirs in tests come from `tests/tmp.js`; a test never writes into the repo.
- An implementer runs only its own test file: `node --test tests/ban-check.test.js` or `node --test tests/land-gaps.test.js`.
- `registry.writeAtomic(file, contents, mode)` is lib/registry.js:359; the five temp-then-rename sites are not folded here (their files are in no group's `owns`; see notes).

## Risks

- `.fankeel/suite.json` is not in row J's `owns` cell in the index, and no other row owns it — Task 2 — the session confirms the index row gains it before Task 2 is dispatched (notes file).
- Another session adds a `renameSync(` to one of the nine files before Task 2 lands — Task 2 — step 1 runs `node scripts/ban-check.js` and compares its 11 lines with the list in Task 2 before writing the table.
- The `scripts/land.js:350` / `lib/suite.js` facts Task 3 pins change under a neighbour — Task 3 — step 1 greps both before writing the record.

## Task 1: ban-check — counted allow entries with a reason

**Files:**
- Modify: `scripts/ban-check.js` — `allow` entries may be `{ path, max, why }`; readTable validates them, scan applies them
- Test: `tests/ban-check.test.js`
- Read: `lib/suite.js` — `verdictOf` (:483-488): base exit 0 then exit 1 is `red`
- Read: `scripts/suite.js` — the `baseline` and verdict lines (:627, :727) the tier test matches

**Interfaces:**
- Consumes: nothing.
- Produces: `readTable(root, file) → { rows: [{ pattern, allow: string[], caps: [{ path: string, max: number, why: string }], instead, incident }] } | { error }`; a hit past a cap prints `<file>:<line>: <pattern> — <instead> (<n> here, the table allows <max>)`.

**Components:** none

**Dispatch:** implementer, sonnet

1. Write the failing tests. In `tests/ban-check.test.js`, change `repo` to take the rows, so its signature and conf line read:

```js
function repo(files, tier = true, rows = ROWS) {
```

and, inside it, in `tests/ban-check.test.js`:

```js
  const conf = Object.assign({ bans: rows }, tier ? { task: [{ dir: '.', run: RUN }] } : {});
```

Then append to `tests/ban-check.test.js`:

```js
const CAPPED = (max) => [{
  pattern: 'renameSync(',
  allow: ['lib/registry.js', { path: 'scripts/a.js', max, why: 'moves a file aside, writes no contents' }],
  instead: 'registry.writeAtomic',
  incident: '8f74caabf',
}];

test('suite-13: { path, max, why } in allow passes up to max lines of that one file and reports every line past it', () => {
  const r = repo({ 'scripts/a.js': TWO, 'scripts/c.js': 'fs.renameSync(a, b);\n' }, false);
  const table = (max) => fs.writeFileSync(path.join(r.dir, 't.json'), JSON.stringify({ bans: CAPPED(max) }));
  table(2);
  assert.deepEqual(ban.main(['--root', r.dir, '--table', 't.json']), { text: 'scripts/c.js:1: renameSync( — registry.writeAtomic', code: 1 });
  table(1);
  assert.equal(ban.main(['--root', r.dir, '--table', 't.json']).text, [
    'scripts/a.js:1: renameSync( — registry.writeAtomic (2 here, the table allows 1)',
    'scripts/a.js:2: renameSync( — registry.writeAtomic (2 here, the table allows 1)',
    'scripts/c.js:1: renameSync( — registry.writeAtomic',
  ].join('\n'));
  const rows = ban.readTable(r.dir, 't.json').rows;
  assert.deepEqual(rows[0].allow, ['lib/registry.js']);
  assert.deepEqual(rows[0].caps, [{ path: 'scripts/a.js', max: 1, why: 'moves a file aside, writes no contents' }]);
});

test('suite-13: an allow entry with no why, no max, a folder path or no shape is refused, exit 2', () => {
  const dir = tmp('fankeel-ban-allow-');
  const cases = [
    [{ path: 'lib/a.js', max: 1 }, /row 0 \(renameSync\(\): allow lib\/a\.js has no why/],
    [{ path: 'lib/a.js', max: 1, why: '  ' }, /allow lib\/a\.js has no why/],
    [{ path: 'lib/a.js', why: 'w' }, /allow lib\/a\.js has no max/],
    [{ path: 'lib/a.js', max: 0, why: 'w' }, /allow lib\/a\.js has no max/],
    [{ path: 'lib/', max: 1, why: 'w' }, /an allow entry with max names one file/],
    [7, /allow is a list of paths/],
    ['', /allow is a list of paths/],
  ];
  for (const [entry, want] of cases) {
    fs.writeFileSync(path.join(dir, 't.json'), JSON.stringify({ bans: [Object.assign({}, ROWS[1], { allow: [entry] })] }));
    const got = ban.main(['--root', dir, '--table', 't.json']);
    assert.equal(got.code, 2, JSON.stringify(entry));
    assert.match(got.text, want, JSON.stringify(entry));
  }
});

test('suite-13: a new call in a file the table allows by count is task-check: red', () => {
  const r = repo({ 'lib/registry.js': LIB, 'scripts/a.js': TWO }, true, CAPPED(2));
  const base = suite(r, '--task-baseline');
  assert.equal(base.ok, true, base.text);
  assert.match(base.text, /^baseline \.: .+ — exit 0, 0 lines, \d+ ms\n/);
  const sha = r.commit({ 'scripts/a.js': TWO + 'fs.renameSync(e, f);\n' }, 'third');
  const got = check(r, r.base + '..' + sha);
  assert.equal(got.ok, false);
  assert.match(got.text, /^red \.: .+ — exit 1, 3 lines \(base 0\)\ntask-check: red\n/);
  assert.match(got.text, /scripts\/a\.js:3: renameSync\( — registry\.writeAtomic \(3 here, the table allows 2\)/);
});
```

2. Run it and watch the three new tests fail:

```
node --test tests/ban-check.test.js
```

3. Write the implementation. In `scripts/ban-check.js`, replace the header comment's allow sentence (lines 16-19, from `// A row:` through `(`oldCall(` is not `myoldCall(`).` on line 19; the rest of line 19, ` Scanned: the tracked files (git ls-files) with a code`, moves to the last line below) with:

```js
// A row: { "pattern": "oldCall(", "allow": ["lib/registry.js", "tests/",
// { "path": "lib/a.js", "max": 2, "why": "..." }], "instead": "...",
// "incident": "..." }; a string in `allow` is an exact path or a prefix ending
// in `/`, where the pattern is the owner's own; { path, max, why } is a call
// the table has judged where it stands (suite-13): up to `max` matching lines
// of that one file pass, past it every line of the file is a hit, and `why`
// says why it stays. A pattern starting with a name character does not match
// inside a longer name (`oldCall(` is not `myoldCall(`).
// Scanned: the tracked files (git ls-files) with a code
```

In `scripts/ban-check.js`, above `readTable`, add:

```js
const norm = (p) => p.replace(/\\/g, '/').replace(/^\.\//, '');

// Null for a good allow entry, else what is wrong with it.
function allowError(a) {
    if (typeof a === 'string') return a ? null : 'allow is a list of paths';
    if (!a || typeof a !== 'object' || Array.isArray(a)) return 'allow is a list of paths';
    if (typeof a.path !== 'string' || !a.path || a.path.endsWith('/')) return 'an allow entry with max names one file';
    if (!Number.isInteger(a.max) || a.max < 1) return 'allow ' + a.path + ' has no max — how many lines stay';
    if (typeof a.why !== 'string' || !a.why.trim()) return 'allow ' + a.path + ' has no why — every call left in place says why';
    return null;
}
```

In `scripts/ban-check.js`, inside `readTable`, replace the `allow` check (lines 49-51) with:

```js
        if (r && r.allow !== undefined) {
            if (!Array.isArray(r.allow)) errors.push('row ' + i + ' (' + name + '): allow is a list of paths');
            else for (const a of r.allow) {
                const bad = allowError(a);
                if (bad) errors.push('row ' + i + ' (' + name + '): ' + bad);
            }
        }
```

In `scripts/ban-check.js`, replace the `return { rows: ... }` of `readTable` (lines 54-61) with:

```js
    return {
        rows: rows.map((r) => {
            const allow = r.allow || [];
            return {
                pattern: r.pattern,
                allow: allow.filter((a) => typeof a === 'string').map(norm),
                caps: allow.filter((a) => typeof a === 'object').map((a) => ({ path: norm(a.path), max: a.max, why: a.why.trim() })),
                instead: r.instead.trim(),
                incident: r.incident.trim(),
            };
        }),
    };
```

In `scripts/ban-check.js`, replace the body of `scan` after the `if (!live.some(...)) continue;` line (lines 98-100, the `text.split(...).forEach` block) with:

```js
        const lines = text.split(/\r?\n/);
        const mine = [];
        for (const r of live) {
            const found = [];
            lines.forEach((line, i) => { if (matches(line, r.pattern)) found.push(i + 1); });
            const cap = r.caps.find((c) => c.path === file);
            if (cap && found.length <= cap.max) continue;
            for (const line of found) mine.push({ file, line, row: r, over: cap ? { n: found.length, max: cap.max } : null });
        }
        mine.sort((a, b) => a.line - b.line);
        hits.push(...mine);
```

(`Array.prototype.sort` is stable, so two rows on one line keep table order, as before.) In `scripts/ban-check.js`, in `main`, replace the last `return` with:

```js
    return {
        text: hits.map((h) => h.file + ':' + h.line + ': ' + h.row.pattern + ' — ' + h.row.instead
            + (h.over ? ' (' + h.over.n + ' here, the table allows ' + h.over.max + ')' : '')).join('\n'),
        code: hits.length ? 1 : 0,
    };
```

4. Run it and watch every test in the file pass:

```
node --test tests/ban-check.test.js
```

5. Commit: `fix(ban-check): allow { path, max, why } — a judged call stays, a new one is red (suite-13)`.

## Task 2: the ban table judges the 11 renameSync( calls

**Files:**
- Modify: `.fankeel/suite.json` — the `renameSync(` row's `allow` gains one `{ path, max, why }` per file; `incident` names suite-13
- Test: `tests/ban-check.test.js`
- Read: `scripts/ban-check.js` — Task 1's `caps` shape
- Read: `lib/phone.js` — :89-100 `take()` claims the inbox by rename
- Read: `lib/suitelock.js` — :113-134 `clearStale()` moves a lock aside and back
- Read: `scripts/commit.js` — :520-527 renames a landed `-commit.md` to `.done.md`
- Read: `scripts/tune.js` — :469-471 and :630-632 move stray files aside
- Read: `hooks/inject.js` — :391-400 temp-then-rename of live.json
- Read: `lib/gatereport.js` — :450-454 temp-then-rename of the schema cache
- Read: `lib/taskcard.js` — :128-130 temp-then-rename of a card
- Read: `scripts/compact-window.js` — :80-84 temp-then-rename keeping the target's mode
- Read: `scripts/migrate.js` — :123-124 temp-then-rename of a pack zip
- Read: `lib/registry.js` — :359 `writeAtomic(file, contents, mode)`

**Interfaces:**
- Consumes: Task 1's `readTable(...).rows[i].caps: [{ path, max, why }]`.
- Produces: none.

**Components:** none

**Dispatch:** implementer, sonnet

1. Check the count still matches. Run:

```
node scripts/ban-check.js
```

It must print exactly 11 lines: hooks/inject.js:397, lib/gatereport.js:453, lib/phone.js:96, lib/suitelock.js:121 and :129, lib/taskcard.js:130, scripts/commit.js:526, scripts/compact-window.js:84, scripts/migrate.js:124, scripts/tune.js:471 and :632. A different set: stop and report it.

2. Write the failing test. In `tests/ban-check.test.js`, replace the test `完成條件 5: the real table on fankeel names no writeSession( and no allowed path, in under 5 seconds` (lines 138-151) with:

```js
test('完成條件 5 and suite-13: the real table on fankeel is green in under 5 seconds, every renameSync( left in place judged with a why', () => {
  const started = Date.now();
  const got = ban.main(['--root', REPO]);
  const ms = Date.now() - started;
  assert.ok(ms < 5000, ms + ' ms');
  assert.deepEqual(got, { text: '', code: 0 });
  const rows = ban.readTable(REPO, null).rows;
  assert.deepEqual(rows.map((x) => x.pattern), ['writeSession(', 'renameSync(']);
  assert.deepEqual(rows[1].allow, ['lib/registry.js', 'tests/']);
  assert.deepEqual(rows[1].caps.map((c) => c.path + ' ' + c.max).sort(), [
    'hooks/inject.js 1', 'lib/gatereport.js 1', 'lib/phone.js 1', 'lib/suitelock.js 2', 'lib/taskcard.js 1',
    'scripts/commit.js 1', 'scripts/compact-window.js 1', 'scripts/migrate.js 1', 'scripts/tune.js 2',
  ]);
  for (const c of rows[1].caps) assert.ok(c.why.length >= 40, c.path + ': a why says what the call does');
});
```

3. Run it and watch it fail:

```
node --test tests/ban-check.test.js
```

4. Write the table. In `.fankeel/suite.json`, replace the whole `renameSync(` row with:

```json
    {
      "pattern": "renameSync(",
      "allow": [
        "lib/registry.js",
        "tests/",
        { "path": "lib/phone.js", "max": 1, "why": "take() claims the inbox by renaming it to a .taking name, so a second reader finds nothing (lib/phone.js:89-90): a move, no contents written" },
        { "path": "lib/suitelock.js", "max": 2, "why": "clearStale() moves a stale lock aside and back (lib/suitelock.js:113-118); the rename is the mutual exclusion, and writeAtomic would overwrite a lock another process took" },
        { "path": "scripts/commit.js", "max": 1, "why": "renames a landed -commit.md to .done.md, the marker scripts/await.js reads (scripts/commit.js:520-524): a move, no contents written" },
        { "path": "scripts/tune.js", "max": 2, "why": "moves stray files outside --src aside into the run's .stray folder (scripts/tune.js:469-471, :630-632): a move, no contents written" },
        { "path": "hooks/inject.js", "max": 1, "why": "hand-rolled temp-then-rename of live.json; registry.writeAtomic(file, contents) replaces it the next time this file is changed" },
        { "path": "lib/gatereport.js", "max": 1, "why": "hand-rolled temp-then-rename of the schema cache; registry.writeAtomic(file, contents) replaces it the next time this file is changed" },
        { "path": "lib/taskcard.js", "max": 1, "why": "hand-rolled temp-then-rename of a task card; registry.writeAtomic(file, contents) replaces it the next time this file is changed" },
        { "path": "scripts/compact-window.js", "max": 1, "why": "hand-rolled temp-then-rename keeping the target's mode; registry.writeAtomic(file, contents, mode) replaces it the next time this file is changed" },
        { "path": "scripts/migrate.js", "max": 1, "why": "hand-rolled temp-then-rename of a pack zip; registry.writeAtomic(file, buf) replaces it the next time this file is changed" }
      ],
      "instead": "registry.writeAtomic(file, contents) (lib/registry.js:359), which retries EPERM and EBUSY and removes its temp file",
      "incident": "8f74caabf folded five hand-rolled atomic writes into registry.writeAtomic; suite-13 judged the 11 left one by one (docs/90-agent/todo/suite-13.md:9), and a new one is still red"
    }
```

5. Run it and watch it pass, then check the tier itself is green:

```
node --test tests/ban-check.test.js
node scripts/ban-check.js
```

The second prints nothing and exits 0.

6. Commit: `fix(suite): ban table judges the 11 renameSync( calls — task tier green (suite-13)`.

## Task 3: the land-test-gaps record held to the code

**Files:**
- Modify: `docs/90-agent/records/2026-11-28-land-test-gaps.md` — the four open 落地了沒 cells say what the code holds today and why suite-12 stays open; a 2026-11-29 section
- Test: `tests/land-gaps.test.js`
- Read: `scripts/land.js` — :342-358 `release` runs `runTests` in `mainCheckout` (:350)
- Read: `lib/suite.js` — reads no `git ls-files`
- Read: `skills/fankeel-verify/SKILL.md` — :58 the mutation row, :88-95 `--fast` only, no `todo.js`
- Read: `skills/fankeel-audit/SKILL.md` — :246-253 the fortnightly pass names `scripts/test-audit.js`
- Read: `tests/suite-baseline.test.js` — the land-side proof goal 2 cites
- Read: `scripts/residue.js` — goal 1's other file
- Read: `scripts/station.js` — goal 3's other file

**Interfaces:**
- Consumes: nothing.
- Produces: none.

**Components:** none

**Dispatch:** implementer, sonnet

1. Check the facts still hold:

```
grep -n "const tree = (wt && mainCheckout(" scripts/land.js
grep -c "ls-files" lib/suite.js
grep -c "todo.js" skills/fankeel-verify/SKILL.md
grep -n "test-audit.js" skills/fankeel-audit/SKILL.md
```

Expected: one hit at :350, `0`, `0`, one hit at :253. A different answer: stop and report it.

2. Write the failing test. Create `tests/land-gaps.test.js`:

```js
'use strict';
// suite-12 (docs/90-agent/todo/suite-12.md:16; design 2026-11-29-todo-patrol §11):
// the 落地了沒 column of docs/90-agent/records/2026-11-28-land-test-gaps.md
// is a claim about the code, so this holds it to the code. A 有 or 一半 cell
// proves itself with a test file on disk; a 沒有 or 一半 cell names every file
// its fix still needs, each on disk, and suite-12 as the entry kept open; and
// the gaps it names are pinned, so the fix that closes one turns this red
// until the row is rewritten.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.resolve(__dirname, '..');
const RECORD = path.join(REPO, 'docs', '90-agent', 'records', '2026-11-28-land-test-gaps.md');
const HEAD = '## suite-12 的目標 1 到 4 接得住哪一類';
const read = (...p) => fs.readFileSync(path.join(REPO, ...p), 'utf8');

function rows() {
  const text = fs.readFileSync(RECORD, 'utf8');
  const at = text.indexOf(HEAD);
  assert.ok(at !== -1, 'no ' + HEAD);
  const out = [];
  for (const l of text.slice(at).split(/\r?\n/).slice(1)) {
    if (l.startsWith('## ')) break;
    if (!l.startsWith('|') || /^\|\s*(?:目標|---)/.test(l)) continue;
    const cells = l.split('|').slice(1, -1).map((c) => c.trim());
    out.push({ goal: cells[0], proof: cells[2], state: cells[3] });
  }
  return out;
}
const paths = (cell) => [...cell.matchAll(/(?:scripts|lib|skills|tests|hooks|agents)\/[\w./-]+\.(?:js|md)/g)].map((m) => m[0]);

test('every 落地了沒 cell is 有, 一半： or 沒有：, one row per goal 1 to 4 and suite-11', () => {
  const got = rows();
  assert.equal(got.length, 5);
  for (const r of got) assert.match(r.state, /^(?:有$|有：|一半：|沒有：)/, r.goal);
});

test('a 有 or 一半 row proves itself with a test file that is on disk', () => {
  const held = rows().filter((r) => /^(?:有|一半)/.test(r.state));
  assert.ok(held.length >= 1);
  for (const r of held) {
    const tests = paths(r.proof).filter((p) => p.startsWith('tests/'));
    assert.ok(tests.length, r.goal + ': no test in 證明');
    for (const p of tests) assert.ok(fs.existsSync(path.join(REPO, p)), r.goal + ': ' + p);
  }
});

test('a 沒有 or 一半 row names the files its fix still needs, each on disk, and suite-12 as the entry kept open', () => {
  const open = rows().filter((r) => /^(?:沒有|一半)：/.test(r.state));
  assert.ok(open.length >= 1);
  for (const r of open) {
    const need = paths(r.state);
    assert.ok(need.length, r.goal + ': names no file');
    for (const p of need) assert.ok(fs.existsSync(path.join(REPO, p)), r.goal + ': ' + p);
    assert.match(r.state, /suite-12 留著開/, r.goal);
  }
});

test('the gaps the record names are still the code — a fix that closes one rewrites its row', () => {
  assert.match(read('scripts', 'land.js'), /const tree = \(wt && mainCheckout\(/, 'goal 1: release no longer runs in the main checkout');
  assert.doesNotMatch(read('lib', 'suite.js'), /ls-files/, 'goal 1: lib/suite.js reads ls-files now');
  const verify = read('skills', 'fankeel-verify', 'SKILL.md');
  assert.doesNotMatch(verify, /todo\.js/, 'goal 3: verify opens a TODO for a red not of this branch now');
  assert.match(verify, /mutations applied N \/ killed K \/ survived S/, 'goal 4: the mutation half lives in verify');
  const audit = read('skills', 'fankeel-audit', 'SKILL.md');
  assert.match(audit, /fortnightly pass[\s\S]{0,1200}scripts\/test-audit\.js/, 'goal 4: audit runs test-audit.js in its fortnightly pass');
  assert.doesNotMatch(audit, /mutation/, 'goal 4: audit samples mutations now');
});
```

3. Run it and watch the third test fail on the record's current cells (goal 1's `沒有：` names no `suite-12 留著開`); the other three pass already:

```
node --test tests/land-gaps.test.js
```

4. Write the record. In `docs/90-agent/records/2026-11-28-land-test-gaps.md`, change the frontmatter line `last_verified: 2026-11-28` to:

```md
last_verified: 2026-11-29
```

In `docs/90-agent/records/2026-11-28-land-test-gaps.md`, replace the rows for goals 1 to 4 (lines 41-44) with:

```md
| 1. release 在乾淨 checkout 跑或只跑 git ls-files 的測試；residue.js 把沒進 git 的測試檔列為缺陷 | C | tests/land-gaps.test.js 釘住現況：release 的 tree 是 mainCheckout（scripts/land.js:350），lib/suite.js 不讀 git ls-files | 沒有：要改 scripts/land.js 的 release 與 scripts/residue.js，不在 task-20261129T020731 J 組的檔案內，suite-12 留著開 |
| 2. verify 跑這次改動碰到的 @slow 測試 | A | tests/suite-baseline.test.js 的 suite-11 兩條：乾淨副本與對照組現在接上 node_modules，land 的完整跑與對照組都跑得到 vitest | 一半：land 這端已補（tests/suite-baseline.test.js）；verify 依改動挑 @slow 要改 skills/fankeel-verify/SKILL.md（:88-95 只跑 --fast），不在 J 組的檔案內，suite-12 留著開 |
| 3. verify 看到不是這條分支造成的紅時開 TODO 指名 commit，station 顯示 main 的紅數 | B | tests/land-gaps.test.js 釘住現況：skills/fankeel-verify/SKILL.md 沒有 todo.js | 沒有：要改 skills/fankeel-verify/SKILL.md（開 TODO 指名弄紅的 commit）與 scripts/station.js（main 的紅數），不在 J 組的檔案內，suite-12 留著開 |
| 4. audit 定期跑 test-audit.js 並抽樣突變 | 不對應任何一次被擋 | tests/land-gaps.test.js 釘住 skills/fankeel-audit/SKILL.md:253 與 skills/fankeel-verify/SKILL.md:58 | 一半：test-audit.js 已在 audit 的雙週檢查（skills/fankeel-audit/SKILL.md:253）；抽樣突變只在 verify（skills/fankeel-verify/SKILL.md:58），audit 沒有，suite-12 留著開 |
```

In `docs/90-agent/records/2026-11-28-land-test-gaps.md`, append at the end:

```md

## 2026-11-29 複查（task-20261129T020731）

上表四格改成程式現在的樣子：目標 4 的 test-audit.js 一半已在 audit 裡，其餘三格的修正都在 scripts/land.js、scripts/residue.js、skills/fankeel-verify/SKILL.md、scripts/station.js，這次任務的 J 組不擁有這些檔，所以 suite-12 留著開。tests/land-gaps.test.js 讀這張表：「有」與「一半」要有測試檔作證明，「沒有」與「一半」要列出還要改的檔，表裡說的缺口也被釘住——補上其中一個的那次改動會讓它變紅，直到改寫那一列。
```

5. Run it and watch it pass:

```
node --test tests/land-gaps.test.js
```

6. Commit: `docs(records): land-test-gaps cells held to the code by tests/land-gaps.test.js (suite-12)`.

## Coverage

| promise | task |
|---|---|
| suite-12 「land 測試落差｜待盤點」: land-test-gaps.md still lists 3 「沒有」 rows and 1 「一半」. Close each with a test, or with a written reason it cannot be tested. | Task 3 — each of the four cells gets a test (tests/land-gaps.test.js) and a written reason naming the files its fix needs; goals 1, 3 and verify's half of 2 stay open because those files are in no group's owns (notes) |
| suite-13 「ban-check｜基線全紅」: 12 `renameSync(` calls in hooks/, lib/ and scripts/ break the ban table. Move each to the owner the table allows, or add the owner to the table with a reason. | Task 1, Task 2 — the owner-in-the-table route, one `{ path, max, why }` per file; the twelfth call is lib/registry.js:348, already allowed |
