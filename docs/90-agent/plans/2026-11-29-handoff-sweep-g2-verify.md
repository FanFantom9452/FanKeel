---
status: design-intent
last_verified: 2026-11-29
---

# 盤點後交棒 G2 verify Implementation Plan

**Goal:** close suite-12 goals 2–4 — verify runs the `@slow` tests a change reaches and files a TODO naming the commit for a red main already had; `station.js main-red` prints main's red count from `mainRed` in `lib/mainred.js`, which N puts on the station status JSON; audit samples mutation — rewrite the 落地了沒 column of the land-test-gaps record and the `tests/land-gaps.test.js` pins that go with it, and take R3's verify half off B's eval verdict.
**Architecture:** one new read, `lib/mainred.js` (`mainRed`, the newest whole-suite base run under `<root>/.fankeel/build/*/suite.json`), behind a `main-red` verb in `scripts/station.js` and documented on `docs/90-agent/reference/station.md`. The rest is skill text in `skills/fankeel-verify/SKILL.md` and `skills/fankeel-audit/SKILL.md`, paid for by trimming unpinned prose so both stay under their byte caps. R3's verify half is a conditional move of the render-review block into `skills/fankeel-verify/render.md`, with the eight tests that pin it re-pointed to read both files. It is measured by the same eval as R2 and reverted when it scores lower.
**Tech Stack:** Node >=22.13 (`package.json` engines), `node:test`, zero dependencies; `claude -p` through `scripts/eval.js` for Task 3 only.
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- No dependency may be added; `node:` built-ins only (`package.json` has no `dependencies`, CONTRIBUTING.md:20-24).
- `scripts/*.js` are thin wrappers over `lib/` (CONTRIBUTING.md:20-21): `mainRed`, its line and its argument parsing live in `lib/mainred.js`, and `scripts/station.js` hands `main-red` over in one line at the top of `main()`, before its own `parseArgs` (which stays as it is).
- A new station CLI verb or flag gets a sentence on `docs/90-agent/reference/station.md`; `tests/station-doc.test.js:17-36` holds flags and routes to that page, and Task 1 adds a test for the verb, which the flag test cannot see.
- `docs/90-agent/reference/station.md` cites `scripts/station.js` by line. `parseArgs` and the header comment are left alone and the :1157 edit adds no line, so citations above `main()` stay put. The one citation below the new line in `main()` (`scripts/station.js:2109`, `hidden by station.hide`, station.md:275) is moved to its new line.
- `mainRed(root)` returns `{ red, tests, at, sha, task, current }` (Task 1 Interfaces): the `## 共用介面` keys plus three the CLI line needs. N passes it through from `lib/station.js` unchanged, and this group does not edit that file.
- `scripts/station.js:1157` is the detail fallback for a session with no transcript. It copies fields one by one into `serializeDetail` and drops `history`, which N's gate page reads. Task 1 adds the field, and the test stubs `focusOf` and spies on `serializeDetail`, so it holds whether or not N has landed.
- Every exported name needs an importer, and a new test file has to be `git add`ed before `tests/source.test.js` sees it (CONTRIBUTING.md:24).
- Skill byte caps: `tests/skill-size.test.js:23` `'fankeel-audit': 24600` and `:25` `'fankeel-verify': 21000`. Measured at 8c5cc0390: verify 20918 B, audit 24309 B. After Task 2's text and trims, measured on a scratch copy: verify 20966, audit 24568. That file is B's, and the caps are not raised.
- Sentences other tests pin in `skills/fankeel-verify/SKILL.md` stay word for word: `tests/inflight-text.test.js:29-31`, `tests/verify-map-wiring.test.js:22-28`, `tests/skills.test.js:601`, `:620-623`, `:788-801`, `:1193-1197`, `:1226-1241`, `:1388-1396`, `:1464-1468`, `tests/stages.test.js:505`. In `skills/fankeel-audit/SKILL.md`, `tests/land-gaps.test.js:68` pins `fortnightly pass[\s\S]{0,1200}scripts/test-audit.js`.
- The red marker suite.js prints for an inherited red is `' — red as at base ' + cmp.base.slice(0, 8) + ': '` (`scripts/suite.js:756`). Verify keys on that text.
- A TODO filed with `todo.js new` has a title `對象｜狀態` and a description `現在：… 缺什麼：… 不補會怎樣：…` (`scripts/todo.js:213-218`, `:88`).
- Indentation is four spaces in `lib/`, `scripts/` and new test files, `'use strict';` first. An edited test keeps its own indentation (`tests/land-gaps.test.js`, `tests/blocks.test.js` and `tests/skills.test.js` use two).
- `docs/90-agent/records/` is the report bucket. The record keeps its frontmatter, with `last_verified` moved to the day it is edited.
- The suite measure lines on `docs/90-agent/todo/suite-12.md:26-30` are what land checks: `count-matches 沒有：` and `count-matches 一半：` on the record == 0, `@slow` on the verify skill >= 2, `todo.js` on the verify skill >= 1, `mutation` on the audit skill >= 1.
- Implementers run only their own test command. The parent runs `suite.js --fast`.

## Risks

- The trims fit with 34 B (verify) and 32 B (audit) of headroom on a scratch measure. A hard wrap that is not reproduced exactly changes the count — hits Task 2 — Task 2 runs `node --test tests/skill-size.test.js` before anything else is committed.
- Row 1 of the record and the goal-1 pins in `tests/land-gaps.test.js` describe G1's work (`function inCleanCheckout(tree, fn)` in `scripts/land.js`, `untrackedTests` in `scripts/residue.js`, from the G1 plan). If G1 has not landed on this branch, both would claim something that is not there — hits Task 2 — Task 2 step 1 checks for G1's commit and stops when it is missing.
- N wires `mainRed` into the station status JSON, and G2 does not wait on N. A sentence on station.md about the JSON field would be false until N lands — hits Task 1 — step 6 adds that sentence only when `lib/station.js` already requires `./mainred.js`.
- Task 1's `Modify:` spans are sized for READ_CAP: `scripts/station.js:1150-2012` and `docs/90-agent/reference/station.md:270-890` hold every edit, and nothing above :1150 of station.js or :270 of station.md is touched — hits Task 1 — the station.md frontmatter is left as it is for that reason.
- Re-pointing to `SKILL.md` + `render.md` joined could miss a test that pins verify text the move takes — hits Task 3 — step 4 runs all eight files, `tests/land-gaps.test.js` and `tests/main-red.test.js` before it commits.
- B's `before:`/`after:` lines might count passing graders rather than passing cases. That would make Task 3's comparison use a different unit — hits Task 3 — Task 3 reads B's report table and counts in the same unit before it compares.
- The verify eval costs about 1.45 USD beyond what the user approved for R2 — hits Task 3 — step 3 stops unless `.fankeel/build/task-20261129T142248/design.md` `## Decisions` has a line approving the verify eval budget, and records `verify: not run` in `docs/90-agent/reports/verify-split-eval.md`.

## Task 1: main's red count, in lib, on the CLI and the station page; the detail fallback keeps `history`

**Covers:** R17, R23
**Components:** none

**Files:**
- Modify: `lib/mainred.js` — new: `mainRed(root)`, `mainRedLine(root)`, `mainRedCli(argv)`
- Modify: `scripts/station.js:1150-2012` — `history: d.history` in the no-transcript detail fallback (:1157); the `main-red` hand-over as the first line of `main()` (:2005)
- Modify: `docs/90-agent/reference/station.md:270-890` — the `scripts/station.js:2109` citation (:275), the `main-red` paragraph after the `--json` paragraph (:880-884)
- Read: `lib/cli.js` — `parseArgsOrExit(prog, argv, options)` → `{ values, positionals }`, exit 2 with `<prog>: unknown argument <flag>` on an unknown flag
- Read: `lib/suite.js` — the `baseline` shape `recordBaseline` writes (`:657-669`): `{ sha, at, command, pass, fail, failed, ok, ms }`, plus `base: 'mine@<sha>'` and `files`
- Read: `lib/json.js` — `readObject(file)` returns a plain object or `null`
- Read: `lib/registry.js` — `findStateRoot(start)` returns a directory or `null`
- Read: `tests/tmp.js` — `tmp(prefix)` scratch directory under the OS temp dir
- Test: `tests/main-red.test.js`
- Test: `tests/station-doc.test.js`
- Test: `tests/station-detail-history.test.js` — new (notes: not yet in the index row's owns)
- Read: `tests/station-focus-route.test.js:20-41`, `:84-105` — the no-transcript fixture and the `get` helper this test copies

**Interfaces:**
- Consumes: none at build time; at run time the fallback forwards whatever `station.focusOf(...).detail.history` holds (N fills it, `## 共用介面` `gateHistory`)
- Produces: `mainRed(root) → { red: number, tests: string[], at: string, sha: string, task: string, current: boolean | null } | null` — `red` the base run's `fail`, `tests` its `failed` names, `at` its ISO time, `sha` the full base sha, `task` the build directory name, `current` whether `sha` is still HEAD (`null` where git cannot say); `null` with no whole-suite base run. N passes it through unchanged (`## 共用介面`, which lists `{ red, tests, at }`; the three extra keys are this shape's); `mainRedLine(root) → string` — `main-red: <red> at <sha8> (<task>, <at>)`, plus ` — main has moved since` when `current` is `false`, or `main-red: no base run recorded under <root>/.fankeel/build`; `mainRedCli(argv)` parses `--root <dir>` (repeatable), refuses anything else with exit 2, and prints one `mainRedLine` per root; CLI `node scripts/station.js main-red [--root <dir>]...`

**Dispatch:** implementer, sonnet — the plan carries the code. The work is transcription: one lib file, two one-line edits in `scripts/station.js`, two new test files, one appended test and one doc paragraph.

1. Write the failing tests. Create `tests/main-red.test.js`.

In `tests/main-red.test.js`, the whole file for now:

```js
'use strict';
// suite-12 goals 2-4 (docs/90-agent/records/2026-11-28-land-test-gaps.md, design
// 2026-11-29-handoff-sweep R17): the station counts main's reds from the newest
// whole-suite base run a task recorded; verify runs the @slow tests a change
// reaches and files a TODO for a red main already had; audit samples mutation.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { mainRed, mainRedLine } = require('../lib/mainred.js');

const ROOT = path.resolve(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'station.js');
const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const C = 'c'.repeat(40);

function base(root, task, baseline) {
    const dir = path.join(root, '.fankeel', 'build', task);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'suite.json'), JSON.stringify({ ok: true, sha: 'f'.repeat(40), baseline }, null, 2) + '\n');
}

function fourRuns(root) {
    base(root, 'task-20261101T000000', { sha: A, at: '2026-11-01T00:00:00.000Z', command: 'npm test', pass: 10, fail: 2, failed: ['x', 'y'], ok: false });
    base(root, 'task-20261102T000000', { sha: B, at: '2026-11-02T00:00:00.000Z', command: 'npm test', pass: 11, fail: 1, failed: ['y'], ok: false });
    base(root, 'task-20261103T000000', { sha: C, at: '2026-11-03T00:00:00.000Z', command: 'npm test', pass: 9, fail: 5, failed: [], ok: false, base: 'mine@' + C });
    base(root, 'task-20261104T000000', { sha: C, at: '2026-11-04T00:00:00.000Z', command: 'npm test', pass: 1, fail: 1, failed: ['z'], ok: false, files: ['tests/z.test.js'] });
}

const git = (cwd, ...args) => spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true });

test('mainRed takes the newest whole-suite base run and passes over mine@ and file-subset runs', () => {
    const root = tmp('fankeel-main-red-');
    fourRuns(root);
    const got = mainRed(root);
    assert.equal(got.task, 'task-20261102T000000');
    assert.equal(got.sha, B);
    assert.equal(got.at, '2026-11-02T00:00:00.000Z');
    assert.equal(got.red, 1);
    assert.deepEqual(got.tests, ['y']);
});

test('mainRed is null where no task recorded a base run, and an unreadable suite.json is skipped', () => {
    const root = tmp('fankeel-main-red-none-');
    assert.equal(mainRed(root), null);
    const dir = path.join(root, '.fankeel', 'build', 'task-20261105T000000');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'suite.json'), '{ not json');
    assert.equal(mainRed(root), null);
});

test('current says whether the base sha is still HEAD of the root', () => {
    const root = tmp('fankeel-main-red-git-');
    assert.equal(git(root, 'init', '-q').status, 0);
    assert.equal(git(root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'one').status, 0);
    const head = git(root, 'rev-parse', 'HEAD').stdout.trim();
    base(root, 'task-20261106T000000', { sha: head, at: '2026-11-06T00:00:00.000Z', command: 'npm test', pass: 3, fail: 2, failed: ['p', 'q'], ok: false });
    assert.equal(mainRed(root).current, true);
    assert.equal(mainRedLine(root), 'main-red: 2 at ' + head.slice(0, 8) + ' (task-20261106T000000, 2026-11-06T00:00:00.000Z)');
    assert.equal(git(root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'two').status, 0);
    assert.equal(mainRed(root).current, false);
    assert.match(mainRedLine(root), / — main has moved since$/);
});

test('station.js main-red prints one line per --root', () => {
    const one = tmp('fankeel-main-red-cli-');
    const two = tmp('fankeel-main-red-cli-empty-');
    fourRuns(one);
    const r = spawnSync(process.execPath, [SCRIPT, 'main-red', '--root', one, '--root', two], { encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^main-red: 1 at bbbbbbbb \(task-20261102T000000, 2026-11-02T00:00:00\.000Z\)/);
    assert.equal(lines[1], 'main-red: no base run recorded under ' + path.join(two, '.fankeel', 'build'));
});

test('main-red takes only --root, and station.js still refuses another bare word', () => {
    for (const extra of [['--json'], ['serve']]) {
        const bad = spawnSync(process.execPath, [SCRIPT, 'main-red', ...extra], { encoding: 'utf8', windowsHide: true });
        assert.equal(bad.status, 2, extra[0]);
        assert.match(bad.stderr, new RegExp('station main-red: unknown argument ' + extra[0]), extra[0]);
    }
    const r = spawnSync(process.execPath, [SCRIPT, 'main-reds'], { encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /station: unknown argument main-reds/);
});
```

In `tests/station-doc.test.js`, append at the end:

```js
// suite-12 goal 3: `main-red` is a positional verb, which the flag test above
// cannot see, so the page is held to naming it and the file that counts.
test('station.md names the main-red verb and lib/mainred.js', () => {
    const page = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'station.md'), 'utf8');
    assert.ok(page.includes('`node scripts/station.js main-red [--root <dir>]...`'), 'main-red is on no page');
    assert.ok(page.includes('`lib/mainred.js`'), 'lib/mainred.js is on no page');
    assert.ok(page.includes('main-red: no base run recorded under'), 'the no-run line is on no page');
});
```

2. Run them and watch them fail:

```sh
node --test tests/main-red.test.js tests/station-doc.test.js
```

Expected: `Cannot find module '../lib/mainred.js'` for main-red, and `main-red is on no page` for station-doc.

3. Write `lib/mainred.js`.

In `lib/mainred.js`, the whole file:

```js
'use strict';
// suite-12 goal 3 (docs/90-agent/records/2026-11-28-land-test-gaps.md): how many
// tests are red on main, read from the newest base run any task recorded —
// suite.js --baseline runs the whole suite at the task's base, which is main
// when the task started (lib/suite.js recordBaseline). A `mine@` base (HEAD less
// one session's commits) and a base run of only the files red here (`files`)
// do not speak for main and are passed over. `scripts/station.js main-red`
// prints it; lib/station.js puts it on the status JSON as `mainRed`.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { readObject } = require('./json.js');
const { parseArgsOrExit } = require('./cli.js');
const { findStateRoot } = require('./registry.js');

// { red, tests, at, sha, task, current } for the newest whole-suite base run
// under <root>/.fankeel/build, or null with none. `current` is whether that sha
// is still HEAD of `root`, null where git cannot say.
function mainRed(root) {
    const build = path.join(root, '.fankeel', 'build');
    let names;
    try {
        names = fs.readdirSync(build);
    } catch (e) {
        return null;
    }
    let best = null;
    for (const task of names) {
        const rec = readObject(path.join(build, task, 'suite.json'));
        const b = rec && rec.baseline;
        if (!b || typeof b.sha !== 'string' || typeof b.at !== 'string' || typeof b.fail !== 'number') continue;
        if ((typeof b.base === 'string' && b.base.startsWith('mine@')) || Array.isArray(b.files)) continue;
        if (!best || b.at > best.at) {
            best = { red: b.fail, tests: Array.isArray(b.failed) ? b.failed : [], at: b.at, sha: b.sha, task };
        }
    }
    if (!best) return null;
    const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', windowsHide: true });
    const sha = head.status === 0 ? head.stdout.trim() : '';
    best.current = sha ? sha.startsWith(best.sha) || best.sha.startsWith(sha) : null;
    return best;
}

// The line `station.js main-red` prints for one root.
function mainRedLine(root) {
    const r = mainRed(root);
    if (!r) return 'main-red: no base run recorded under ' + path.join(root, '.fankeel', 'build');
    return 'main-red: ' + r.red + ' at ' + r.sha.slice(0, 8) + ' (' + r.task + ', ' + r.at + ')'
        + (r.current === false ? ' — main has moved since' : '');
}

// `station.js main-red [--root <dir>]...`: one line per root, the registry the
// command runs in when none is named. Reads files, starts and writes nothing.
function mainRedCli(argv) {
    const { values, positionals } = parseArgsOrExit('station main-red', argv, { root: { type: 'string', multiple: true } });
    if (positionals.length) {
        process.stderr.write('station main-red: unknown argument ' + positionals[0] + '\n');
        process.exit(2);
    }
    const roots = values.root && values.root.length ? values.root : [findStateRoot(process.cwd()) || process.cwd()];
    for (const r of roots) process.stdout.write(mainRedLine(path.resolve(r)) + '\n');
}

module.exports = { mainRed, mainRedLine, mainRedCli };
```

4. Wire the verb. In `scripts/station.js`, in `main()`, directly above `const args = parseArgs(process.argv.slice(2));` (:2005), add:

```js
    // suite-12 goal 3: main's red count per root, parsed and printed in lib/mainred.js.
    if (process.argv[2] === 'main-red') return require('../lib/mainred.js').mainRedCli(process.argv.slice(3));
```

5. Keep `history` on the fallback. In `scripts/station.js`, in the `/station/detail/<id>.js` handler's no-transcript fallback (:1157), replace

```js
                return send(200, 'text/javascript; charset=utf-8', station.serializeDetail({ sessionId: wanted[1], detail: {}, tasks: d.tasks, states: d.states, since: d.since, gate: d.gate, shells: d.shells }), noStore);
```

with, in `scripts/station.js`:

```js
                return send(200, 'text/javascript; charset=utf-8', station.serializeDetail({ sessionId: wanted[1], detail: {}, tasks: d.tasks, states: d.states, since: d.since, gate: d.gate, shells: d.shells, history: d.history }), noStore);
```

Write the test first, run it red, then make the edit above. Create `tests/station-detail-history.test.js`.

In `tests/station-detail-history.test.js`, the whole file:

```js
'use strict';
// R23 (design 2026-11-29-handoff-sweep): a session with no transcript gets its
// detail from focusOf (scripts/station.js, the /station/detail/<id>.js fallback),
// which copied fields one by one and dropped `history`, so the gate page drew no
// past gates there. focusOf is stubbed and serializeDetail spied on, so this holds
// the hand-off itself, whatever lib/station.js does with the field.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const SID = 'efefefef-6666-4666-8666-666666666666';
const ROWS = [{ at: '2026-11-29T10:00:00.000Z', stage: 'design', header: 'Design', question: 'Design -> Plan?', picked: 'Go', by: 'user', report: null }];

const get = (url) => new Promise((resolve, reject) => {
    http.get(url, { agent: false }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    }).on('error', reject);
});

test('the no-transcript detail fallback hands focusOf\'s history to serializeDetail', async () => {
    const base = tmp('fankeel-detail-history-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    registry.ensureLayout(root);
    registry.writeSession(root, SID, { active: false, task: 'history fixture', stage: 'plan', route: ['design', 'plan', 'build'],
        started: '2026-11-29T09:00:00.000Z', configDir: cfg });
    const realFocus = station.focusOf;
    const realSer = station.serializeDetail;
    let seen = null;
    station.focusOf = (...a) => {
        const got = realFocus(...a);
        if (got && got.detail) got.detail.history = ROWS;
        return got;
    };
    station.serializeDetail = (x) => {
        if (x && x.sessionId === SID) seen = x;
        return realSer(x);
    };
    const prev = process.cwd();
    process.chdir(root);
    const s = await serve({ configDir: cfg, roots: [root], port: 0, idleMs: 60e3, open: false });
    try {
        const r = await get(s.url + 'station/detail/' + SID + '.js');
        assert.equal(r.status, 200, r.text);
        assert.ok(seen, 'serializeDetail was not called for the session');
        assert.deepEqual(seen.history, ROWS);
    } finally {
        s.close();
        process.chdir(prev);
        station.focusOf = realFocus;
        station.serializeDetail = realSer;
    }
});
```

```sh
node --test tests/station-detail-history.test.js
```

Expected before the edit: `seen.history` is `undefined`, so the `deepEqual` fails. After it, the test passes.

6. Document it. In `docs/90-agent/reference/station.md`, directly after the `--json` paragraph (it ends ``(`scripts/station.js:192`, `process.stderr.write('station: unknown argument ' + extra[0] + '\n');`).``), add:

```md

`node scripts/station.js main-red [--root <dir>]...` prints how many tests are red on main, one line per root (the registry the command runs in when no `--root` is given), and starts and writes nothing. The count is `mainRed` in `lib/mainred.js`: the newest base run any task recorded under `<root>/.fankeel/build/*/suite.json`, passing over a `mine@` base and a base run of only the files red on a branch, since neither speaks for main. The line reads `main-red: <n> at <sha8> (<task>, <at>)`, with ` — main has moved since` when that sha is no longer HEAD, or `main-red: no base run recorded under <dir>`. The page does not draw the count.
```

Then run `grep -n "require('./mainred.js')" lib/station.js`. If it prints a line, append this sentence to the paragraph just added: `` The status JSON carries the same object as `mainRed`, `null` when the read fails (`lib/station.js:<n>`). ``, with `<n>` the line it printed. If it prints nothing, add no sentence.

Then run `grep -n "hidden by station.hide" scripts/station.js`, and in `docs/90-agent/reference/station.md` change `scripts/station.js:2109` (:275) to that line number.

7. Run them and watch them pass:

```sh
node --test tests/main-red.test.js tests/station-doc.test.js tests/station-cli.test.js tests/station-detail-history.test.js tests/station-focus-route.test.js
```

Expected: all pass.

8. `git add lib/mainred.js tests/main-red.test.js tests/station-detail-history.test.js`, then commit. The build loop writes the commit file the brief names, and the message ends with two trailer lines, `Fankeel-Req: R17` and `Fankeel-Req: R23`.

## Task 2: verify and audit text, the record's 落地了沒 column, the land-gaps pins

**Covers:** R17
**Components:** none

**Files:**
- Modify: `skills/fankeel-verify/SKILL.md` — the `@slow` paragraph and the main-red paragraph after `## Always run`, plus three unpinned trims
- Modify: `skills/fankeel-audit/SKILL.md` — the mutation sample after the `test-audit.js` line (:253)
- Modify: `docs/90-agent/records/2026-11-28-land-test-gaps.md` — rows :41-44 rewritten, a new dated section
- Read: `scripts/suite.js` — the ` — red as at base <sha8>: ` marker (:756)
- Read: `tests/skill-size.test.js` — the caps (:23, :25)
- Read: `agents/fankeel-mutator.md` — one mutation, one `node --test` command, restore
- Read: `scripts/land.js`, `scripts/residue.js` — G1's `function inCleanCheckout(tree, fn)` and `untrackedTests`
- Test: `tests/main-red.test.js`
- Test: `tests/land-gaps.test.js` — header comment, test 3 (:50-59) and test 4 (:61-70)

**Interfaces:**
- Consumes: `node scripts/station.js main-red [--root <dir>]...` and `lib/mainred.js` from Task 1
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries every sentence. The work is transcription plus one byte count.

1. Check that G1 is on this branch. If this prints no commit, stop and report that row 1 and the goal-1 pins cannot be written yet:

```sh
git log --oneline 8c5cc0390..HEAD -- scripts/residue.js scripts/land.js
grep -n "function inCleanCheckout(tree, fn)" scripts/land.js
grep -n "untrackedTests" scripts/residue.js
```

2. Write the failing tests. In `tests/main-red.test.js`, add at the end:

```js
const flat = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\s+/g, ' ');

test('verify runs the @slow tests the change reaches, station-ui changes included', () => {
    const v = flat('skills', 'fankeel-verify', 'SKILL.md');
    assert.match(v, /Then the `@slow` tests this change reaches, which `--fast` skipped/);
    assert.match(v, /`git diff --name-only <base>\.\.HEAD`/);
    assert.match(v, /`npm --prefix station-ui test`/);
    assert.match(v, /`@slow: none reached`/);
    assert.ok((v.match(/@slow/g) || []).length >= 2);
});

test('verify files a TODO naming the commit for a red main already had, and names station.js main-red', () => {
    const v = flat('skills', 'fankeel-verify', 'SKILL.md');
    assert.match(v, /A red the run marks ` — red as at base <sha8>` is main's, not this branch's/);
    assert.match(v, /`git log -1 --format=%h <base> -- <its file>`/);
    assert.match(v, /`node <plugin>\/scripts\/todo\.js new --label suite`/);
    assert.match(v, /`<test>｜main 紅`/);
    assert.match(v, /`node <plugin>\/scripts\/station\.js main-red`/);
});

test('the marker verify keys on is the one suite.js prints for a red at base', () => {
    assert.match(fs.readFileSync(path.join(ROOT, 'scripts', 'suite.js'), 'utf8'), /' — red as at base ' \+ cmp\.base\.slice\(0, 8\)/);
});

test('audit samples mutation beside test-audit.js and leaves a survivor to the user', () => {
    const a = flat('skills', 'fankeel-audit', 'SKILL.md');
    assert.match(a, /lists stale and duplicate tests, deleting none\. Then sample mutation:/);
    assert.match(a, /one `fankeel:fankeel-mutator` each \(`isolation: "worktree"`\)/);
    assert.match(a, /keep, fix or drop/);
});

test('the record has no 沒有： or 一半： left, and every goal row cites a test on disk', () => {
    const rec = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'records', '2026-11-28-land-test-gaps.md'), 'utf8');
    assert.doesNotMatch(rec, /沒有：|一半：/);
    const head = rec.indexOf('## suite-12 的目標 1 到 4 接得住哪一類');
    const rows = rec.slice(head).split(/\r?\n/).filter((l) => /^\| [1-4]\. /.test(l));
    assert.equal(rows.length, 4);
    for (const r of rows) {
        const cells = r.split('|').slice(1, -1).map((c) => c.trim());
        assert.match(cells[3], /^有：/, cells[0]);
        const tests = [...cells[2].matchAll(/tests\/[\w./-]+\.test\.js/g)].map((m) => m[0]);
        assert.ok(tests.length, cells[0] + ': no test in 證明');
        for (const t of tests) assert.ok(fs.existsSync(path.join(ROOT, t)), t);
    }
});
```

In `tests/land-gaps.test.js`, replace the last three lines of the header comment

```js
// its fix still needs, each on disk, and suite-12 as the entry kept open; and
// the gaps it names are pinned, so the fix that closes one turns this red
// until the row is rewritten.
```

with, in `tests/land-gaps.test.js`:

```js
// its fix still needs, each on disk, and suite-12 as the entry kept open; and
// since 2026-11-29 (task-20261129T142248, every goal 有) the fixes are pinned,
// so undoing one turns this red until its row is rewritten.
```

In `tests/land-gaps.test.js`, in test 3, delete the line `  assert.ok(open.length >= 1);`. Zero open rows then passes.

In `tests/land-gaps.test.js`, replace test 4 (from `test('the gaps the record names are still the code` through its closing `});`) with:

```js
test('the fixes the record names are the code — undoing one rewrites its row', () => {
  const land = read('scripts', 'land.js');
  assert.match(land, /function inCleanCheckout\(tree, fn\)/, 'goal 1: release no longer runs in a clean checkout');
  assert.match(land, /const tree = \(wt && mainCheckout\(/, 'goal 1: the land-log no longer names the main checkout');
  assert.match(read('scripts', 'residue.js'), /untrackedTests/, 'goal 1: residue.js no longer lists untracked test files');
  const verify = read('skills', 'fankeel-verify', 'SKILL.md');
  assert.match(verify, /todo\.js new --label suite/, 'goal 3: verify no longer opens a TODO for a red not of this branch');
  assert.match(read('lib', 'mainred.js'), /function mainRed\(root\)/, 'goal 3: nothing counts main\'s reds');
  assert.match(verify, /mutations applied N \/ killed K \/ survived S/, 'goal 4: the mutation half left verify');
  const audit = read('skills', 'fankeel-audit', 'SKILL.md');
  assert.match(audit, /fortnightly pass[\s\S]{0,1200}scripts\/test-audit\.js/, 'goal 4: audit runs test-audit.js in its fortnightly pass');
  assert.match(audit, /Then sample mutation:/, 'goal 4: audit no longer samples mutation');
});
```

3. Run them and watch the new ones fail:

```sh
node --test tests/main-red.test.js tests/land-gaps.test.js
```

Expected: the five new main-red tests fail, and land-gaps test 4 fails on `goal 3: verify no longer opens a TODO`.

4. Edit `skills/fankeel-verify/SKILL.md`. First the trims. They pay for the new text under the 21000 cap, and no test pins them.

In `skills/fankeel-verify/SKILL.md`, delete the whole paragraph that starts `A figure here has broken three ways` (four lines, :63-66), and the blank line after it.

In `skills/fankeel-verify/SKILL.md`, replace the two lines

```md
Rewording does not exempt you. Any phrasing that implies success without a run is
the same violation.
```

with, in `skills/fankeel-verify/SKILL.md`:

```md
Rewording does not exempt you.
```

In `skills/fankeel-verify/SKILL.md`, under `**A coverage claim states its denominator.**`, delete the last three lines of the paragraph (`` `survey` is already honest this way `` … `reported as though it had read them all.`). The paragraph then ends `not "the pages".`

In `skills/fankeel-verify/SKILL.md`, replace

```md
is judgement over pages nothing can grep — wide reading, narrow answer. What it
buys is a smaller context rather than a cheaper or a quicker one, and less of
that than it looks: the pages here have already been named.
Dispatch it anyway, as `fankeel-reader`: one reader per page the change
```

with, in `skills/fankeel-verify/SKILL.md`:

```md
is judgement over pages nothing can grep — wide reading, narrow answer.
Dispatch it as `fankeel-reader`: one reader per page the change
```

Then the additions. In `skills/fankeel-verify/SKILL.md`, directly after the line `stands.` that ends `## Always run: build, test and lint`, add:

```md

Then the `@slow` tests this change reaches, which `--fast` skipped: each
`tests/*.test.js` with `@slow` in a test name that `git diff --name-only <base>..HEAD`
lists, or whose `require(` names a listed file, run as `node --test <files>`; a
listed path under `station-ui/` adds `npm --prefix station-ui test`. One row
each, or one line: `@slow: none reached`.

A red the run marks ` — red as at base <sha8>` is main's, not this branch's.
Per test, `git log -1 --format=%h <base> -- <its file>` names the commit that
made it red; unless `todo.js list` has it, file it with
`node <plugin>/scripts/todo.js new --label suite`, title `<test>｜main 紅`, the
body naming that commit. `node <plugin>/scripts/station.js main-red` prints
how many main has.
```

5. Edit `skills/fankeel-audit/SKILL.md`. Replace the line

```md
`node <plugin>/scripts/test-audit.js [--root <dir>]` lists stale and duplicate tests, deleting none.
```

with, in `skills/fankeel-audit/SKILL.md`:

```md
`node <plugin>/scripts/test-audit.js [--root <dir>]` lists stale and duplicate tests, deleting none.
Then sample mutation: three tests it did not list, one `fankeel:fankeel-mutator`
each (`isolation: "worktree"`) given a `path:line` the test guards, the change
and its `node --test` command; one still green goes to the gate for the user to
keep, fix or drop.
```

6. Measure both before going on:

```sh
node --test tests/skill-size.test.js tests/inflight-text.test.js tests/verify-map-wiring.test.js tests/skills.test.js tests/stages.test.js
```

If `skill-size` fails on verify, the trims above were not reproduced exactly. Diff against the step text. Do not raise the cap, and do not cut a sentence another test pins (Global Constraints).

7. Edit `docs/90-agent/records/2026-11-28-land-test-gaps.md`. Set `last_verified:` to the day of the edit. Replace the four goal rows (:41-44) with:

In `docs/90-agent/records/2026-11-28-land-test-gaps.md`, the four rows:

```md
| 1. release 在乾淨 checkout 跑或只跑 git ls-files 的測試；residue.js 把沒進 git 的測試檔列為缺陷 | C | tests/land-tracked-tests.test.js（task-20261129T142248 G1 組）：release 只跑 `git ls-files` 列出的測試，residue.js 把沒進 git 的測試檔列為缺陷；tests/land-gaps.test.js 釘 `inCleanCheckout` 與 `untrackedTests` | 有：G1 組改了 scripts/land.js 與 scripts/residue.js |
| 2. verify 跑這次改動碰到的 @slow 測試 | A | tests/main-red.test.js 釘 skills/fankeel-verify/SKILL.md 跑改動碰到的 `@slow` 測試，動到 station-ui 加跑 vitest；land 這端是 tests/suite-baseline.test.js | 有：verify 與 land 兩端都跑得到 @slow |
| 3. verify 看到不是這條分支造成的紅時開 TODO 指名 commit，station 顯示 main 的紅數 | B | tests/main-red.test.js：verify 對 ` — red as at base` 的紅用 todo.js 開 TODO，指名 `git log -1` 找到的 commit；lib/mainred.js 的 `mainRed` 從最新的 base run 數 main 的紅，`station.js main-red` 印出；tests/station-doc.test.js 釘 station.md 上的說明 | 有：數字由 `station.js main-red` 印出，`mainRed` 也供 station 狀態 JSON 取用；畫進 station 頁面是使用者 2026-11-29 選的另開任務 |
| 4. audit 定期跑 test-audit.js 並抽樣突變 | 不對應任何一次被擋 | tests/main-red.test.js 釘 skills/fankeel-audit/SKILL.md 雙週檢查裡 test-audit.js 之後的抽樣突變；tests/test-audit.test.js 釘 test-audit.js | 有：audit 的雙週檢查跑 test-audit.js，再抽三個測試交給 fankeel-mutator，改壞還綠的列給使用者 |
```

In `docs/90-agent/records/2026-11-28-land-test-gaps.md`, append at the end of the file:

```md

## 2026-11-29 落地（task-20261129T142248）

上表目標 1 到 4 四格改成「有」：目標 1 是 G1 組（scripts/land.js、scripts/residue.js），目標 2 到 4 是 G2 組（skills/fankeel-verify/SKILL.md、lib/mainred.js、scripts/station.js、skills/fankeel-audit/SKILL.md），證明都在 tests/main-red.test.js 與證明欄列的測試檔。tests/land-gaps.test.js 原本釘改之前的缺口，同一次改成釘修好後的樣子：第三個測試不再要求至少一列未落地，第四個測試釘 `inCleanCheckout`、`untrackedTests`、verify 的 `todo.js new --label suite`、`mainRed` 與 audit 的抽樣突變。E（機器負載）仍不在任何目標裡。
```

8. Run them and watch them pass:

```sh
node --test tests/main-red.test.js tests/land-gaps.test.js tests/skill-size.test.js
```

Expected: all pass.

9. Commit. The build loop writes the commit file, and the message ends with `Fankeel-Req: R17`.

## Task 3: R3 verify half — split verify only if B's verdict, the budget and its own eval allow it

**Covers:** R3
**Components:** none

**Files:**
- Modify: `skills/fankeel-verify/SKILL.md` — on the split path only, the render block (`When the claim under evidence is about what a page shows,` through ``A non-zero mockup-match exit is never `ship`.``) is replaced by a pointer line
- Modify: `skills/fankeel-verify/render.md` — new step file holding that block, on the split path only
- Modify: `docs/90-agent/reports/verify-split-eval.md` — new report, written on every path
- Test: `tests/mockup-match.test.js` — :141, on the split path only; this and the seven below are re-pointed to read `SKILL.md` and `render.md` joined
- Test: `tests/render-preflight.test.js` — :125
- Test: `tests/render-quality.test.js` — :43
- Test: `tests/render-reviewer-layout.test.js` — :22
- Test: `tests/render-walk.test.js` — :153
- Test: `tests/blocks.test.js` — :240
- Test: `tests/skills.test.js` — :16, every verify read, :789, :1195
- Test: `tests/render-json-repo.test.js` — :55-62
- Read: `docs/90-agent/reports/design-split-eval.md` — B's `before: <sha> pass <n> fail <m>`, `after: …` and `verdict: split-ok | stop` lines after its frontmatter, found with `/^before: /m`, not by line number
- Read: `.fankeel/build/task-20261129T142248/design.md` — `## Decisions`, checked for a line approving the verify eval budget
- Read: `skills/fankeel-design/SKILL.md` — the pointer form the design split used (:94)
- Read: `scripts/eval.js` — `--all --model <m> --runs <n> --summary <path> --max-budget-usd <n>` (:6); a case passes when `passed === runs` in the summary's `cases[]`

**Interfaces:**
- Consumes: `docs/90-agent/reports/design-split-eval.md` `before:`/`after:`/`verdict:` lines, from group B (`## 共用介面`)
- Produces: `docs/90-agent/reports/verify-split-eval.md` — frontmatter, then B's `before:`, `after:` and `verdict:` lines copied as they stand, then one `verify:` line: `verify: <sha> pass <n> fail <m> — kept` | `verify: <sha> pass <n> fail <m> — reverted, pass <n> < before <m>` | `verify: not split — verdict: stop` | `verify: not run — no approved budget in design.md ## Decisions`. land does the `todo.js amend` on inject-9 from it. This task edits neither `design-split-eval.md` nor `docs/90-agent/todo/inject-9.md`; B owns both.

**Dispatch:** in-session — the paid eval has to run with `CLAUDE_CODE_CHILD_SESSION` cleared. It costs about 1.45 USD beyond what the user approved for R2, so it waits on a recorded approval. The keep-or-revert call is R3's ruling against B's numbers, and it belongs in the session that holds the gate.

1. Read B's three lines with `/^before: /m`:

```sh
node -e "
const s = require('fs').readFileSync('docs/90-agent/reports/design-split-eval.md', 'utf8');
for (const k of ['before', 'after', 'verdict']) { const m = new RegExp('^' + k + ': .*$', 'm').exec(s); if (!m) { console.error('no ' + k + ': line'); process.exit(1); } console.log(m[0]); }
"
```

Write `docs/90-agent/reports/verify-split-eval.md` now, with the three printed lines. Step 2, 3 or 6 fills the `verify:` line, whichever one ends the task.

In `docs/90-agent/reports/verify-split-eval.md`, the whole file:

```md
---
status: current
last_verified: 2026-11-29
---

before: <B's before: line, copied>
after: <B's after: line, copied>
verdict: <B's verdict: line, copied>
verify: <the line the step that ends this task gives>

R3 的 verify 這一半（design 2026-11-29-handoff-sweep §1 R3）：B 組的 design 拆分 eval 判 `verdict:` 之後，verify 站照 design 的方式把畫面審查段搬到 skills/fankeel-verify/render.md，再用同一量法（`node scripts/eval.js --all --model sonnet --runs 1 --max-budget-usd 1`）跑一次；通過數少於 `before:` 就撤回。inject-9 的 amend 由 land 依這一行做。
```

Each `<…>` above is filled with the literal text named, never left in the file.

2. If the `verdict:` line is `verdict: stop`, the `verify:` line is `verify: not split — verdict: stop`. Commit the report (message ends `Fankeel-Req: R3`). The task is done.

3. On `verdict: split-ok`, check the budget before anything is paid for or moved. `.fankeel/build/task-20261129T142248/design.md` must have, under `## Decisions`, a line approving the verify eval budget (about 1.45 USD). If this prints `none`, the `verify:` line is `verify: not run — no approved budget in design.md ## Decisions`. Commit the report, stop, and name the missing approval on the report for the gate:

```sh
node -e "
const s = require('fs').readFileSync('.fankeel/build/task-20261129T142248/design.md', 'utf8');
const d = (/^## Decisions\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(s) || [, ''])[1];
console.log(d.split(/\r?\n/).filter((l) => /verify/i.test(l) && /eval/i.test(l)).join('\n') || 'none');
"
```

4. Make the split. This command moves the block verbatim, from its first line through its last, into `skills/fankeel-verify/render.md`, and leaves one pointer:

```sh
node -e "
const fs = require('fs');
const f = 'skills/fankeel-verify/SKILL.md';
const s = fs.readFileSync(f, 'utf8');
const a = s.indexOf('When the claim under evidence is about what a page shows,');
const endMark = 'A non-zero mockup-match exit is never \`ship\`.\n';
const e = s.indexOf(endMark, a);
if (a < 0 || e < 0) { console.error('markers not found'); process.exit(1); }
const b = e + endMark.length;
const head = '---\nstatus: current\nlast_verified: ' + new Date().toISOString().slice(0, 10) + '\nsource_of_truth: skills/fankeel-verify/SKILL.md\n---\n\n# fankeel-verify — the page review\n\nRead when the claim under evidence is about what a page shows.\n\n';
fs.writeFileSync('skills/fankeel-verify/render.md', head + s.slice(a, b));
const ptr = 'When the claim under evidence is about what a page shows, read [render.md](render.md) before the adversary goes out: the render reviewer, its flow rows, \`blocks.js\` and \`mockup-match.js\`. Leave it off a change with no screen behind it.\n';
fs.writeFileSync(f, s.slice(0, a) + ptr + s.slice(b));
"
```

Then re-point the eight tests to read `SKILL.md` and `render.md` joined.

In `tests/mockup-match.test.js`, replace (:141)

```js
    const verify = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8');
```

with, in `tests/mockup-match.test.js`:

```js
    const verify = ['SKILL.md', 'render.md'].map((f) => fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', f), 'utf8')).join('\n');
```

In `tests/render-preflight.test.js`, at :125, replace the `read(…)` call on verify's `SKILL.md` with:

```js
read('skills/fankeel-verify/SKILL.md') + '\n' + read('skills/fankeel-verify/render.md')
```

In `tests/render-quality.test.js`, replace (:43)

```js
    for (const s of ['fankeel-build', 'fankeel-verify']) assert.match(read('skills', s, 'SKILL.md'), /`quality: ship`/, s);
```

with, in `tests/render-quality.test.js`:

```js
    assert.match(read('skills', 'fankeel-build', 'SKILL.md'), /`quality: ship`/, 'fankeel-build');
    assert.match(read('skills', 'fankeel-verify', 'SKILL.md') + ' ' + read('skills', 'fankeel-verify', 'render.md'), /`quality: ship`/, 'fankeel-verify');
```

In `tests/render-reviewer-layout.test.js`, at :22, replace `read('skills', 'fankeel-verify', 'SKILL.md')` with:

```js
read('skills', 'fankeel-verify', 'SKILL.md') + ' ' + read('skills', 'fankeel-verify', 'render.md')
```

In `tests/render-walk.test.js`, replace (:153)

```js
    const v = flat('skills', 'fankeel-verify', 'SKILL.md');
```

with, in `tests/render-walk.test.js`:

```js
    const v = flat('skills', 'fankeel-verify', 'SKILL.md') + ' ' + flat('skills', 'fankeel-verify', 'render.md');
```

In `tests/blocks.test.js`, replace (:240)

```js
  const flat = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
```

with, in `tests/blocks.test.js`:

```js
  const flat = ['SKILL.md', 'render.md'].map((f) => fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', f), 'utf8')).join('\n').replace(/\s+/g, ' ');
```

In `tests/skills.test.js`, directly after `const read = (n) => …` (:16), add:

```js
// fankeel-verify's page review lives in render.md since R3's split (2026-11-29-handoff-sweep); a test of verify reads both.
const readVerify = () => read('fankeel-verify') + '\n' + fs.readFileSync(path.join(DIR, 'fankeel-verify', 'render.md'), 'utf8');
const readOf = (n) => (n === 'fankeel-verify' ? readVerify() : read(n));
```

Then, in `tests/skills.test.js`, replace every `read('fankeel-verify')` with `readVerify()` (:620, :633, :1227, :1238, :1389, :1464):

```sh
node -e "const fs = require('fs'); const f = 'tests/skills.test.js'; const s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.split(\"read('fankeel-verify')\").join('readVerify()'));"
```

By hand, in `tests/skills.test.js`, change :789 `const flat = read(n).replace(/\s+/g, ' ');` to `const flat = readOf(n).replace(/\s+/g, ' ');` and :1195 `const text = read(n);` to `const text = readOf(n);`.

In `tests/render-json-repo.test.js`, directly above `test('the three rule files say no render.json is not a reason to skip` (:54), add:

```js
// fankeel-verify's page review lives in render.md since R3's split (2026-11-29-handoff-sweep).
const ruleText = (f) => (f === 'skills/fankeel-verify/SKILL.md'
    ? ['SKILL.md', 'render.md'].map((n) => fs.readFileSync(path.join(root, 'skills', 'fankeel-verify', n), 'utf8')).join('\n')
    : fs.readFileSync(path.join(root, f), 'utf8'));
```

and in that test replace both `fs.readFileSync(path.join(root, f), 'utf8')` with `ruleText(f)`.

Run them:

```sh
node --test tests/mockup-match.test.js tests/render-preflight.test.js tests/render-quality.test.js tests/render-reviewer-layout.test.js tests/render-walk.test.js tests/blocks.test.js tests/skills.test.js tests/render-json-repo.test.js tests/skill-size.test.js tests/verify-map-wiring.test.js tests/land-gaps.test.js tests/main-red.test.js
```

A red in one of these on a phrase the move took is a missed re-point: give that read the same join. A red on a phrase still in SKILL.md is a broken move: restore SKILL.md and report it. Commit the split. The message ends with `Fankeel-Req: R3`. Keep its sha as `<split>`.

5. Run the same eval R2 used, on this tree:

```sh
env -u CLAUDE_CODE_CHILD_SESSION node scripts/eval.js --all --model sonnet --runs 1 --max-budget-usd 1 --summary .fankeel/build/task-20261129T142248/verify-split-eval.json
node -e "const d=require('./.fankeel/build/task-20261129T142248/verify-split-eval.json');const p=d.cases.filter(c=>c.runs>0&&c.passed===c.runs).length;console.log('verify: '+d.sha+' pass '+p+' fail '+(d.cases.length-p))"
```

Before comparing, check that B's report counts the same unit as this line, which counts cases (Risks). Then compare the pass count with the pass count on the `before:` line.

6. Rule. If the pass count is not below `before:`, the `verify:` line is the printed line plus ` — kept`. If it is below, revert (the revert takes the test re-points with it), and the `verify:` line is the printed line plus ` — reverted, pass <n> < before <m>`:

```sh
git revert --no-edit <split>
```

Write the `verify:` line into `docs/90-agent/reports/verify-split-eval.md` and commit it. The message ends with `Fankeel-Req: R3`.

## Coverage

| R | promise | task |
|---|---|---|
| R3 | R2 拆後通過數不少於拆前，才把 plan、verify 站照 design 的方式各拆一個步驟檔；拆完 plan、verify 各再跑一次同量法 eval，任一站少於拆前就撤回那一站並寫原因。（verify 這一半；plan 那一半與 inject-9 是 B 組） | Task 3 |
| R23 | （G2 只補一處）沒有 transcript 的 session 走 focusOf 退路時，station detail 照樣帶 `history`，gate 頁畫得出過去的關卡；其餘是 N 組 | Task 1 |
| R17 | land 測試落差，照 docs/90-agent/records/2026-11-28-land-test-gaps.md 的四個目標：(2) verify 跑這次改動碰到的 `@slow` 測試；(3) verify 遇到不是本分支造成的紅，用 todo.js 開 TODO 指名弄紅的 commit，`station.js main-red` 與 station 狀態 JSON 給出 main 目前幾個紅（JSON 欄由 N 組接；畫進頁面是另開的 station 任務）；(4) audit 定期跑 test-audit.js 並抽樣 mutation。驗收：該紀錄 :41-44「落地了沒」欄沒有「沒有：」「一半：」，加條目上的 measure: 各行（目標 1 是 G1 組） | Task 1, Task 2 |
