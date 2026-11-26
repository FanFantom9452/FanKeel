---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — D card Implementation Plan

**Goal:** a declared task-card schema checked against `lib/taskcard.js`, a card written for a task that stood down at land without `task.js land` (marked `land: not recorded`), and the land-21 process-tree reap run from `task.js down` and from `task.js land` on a task with no worktree.
**Architecture:** `lib/taskcard.js` gains a `SECTIONS` table and a `landed` input; `docs/90-agent/reference/task-card.md` mirrors `SECTIONS` row for row and a test reads both. `task.js down`'s unlanded branch calls the same `record.js fileClosing` that `task.js land` calls, and `land.js closingLines` no longer returns early on a missing `land` field. `scripts/land.js` exports `reapLines(root, data, sessionId)`, a wrapper over the existing `procLines`, which `cmdDown` and `cmdLand` (no worktree) call.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), CommonJS, `node:test`, no dependencies.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

## Global Constraints

- `package.json`: `"engines": { "node": ">=22.13" }`, no `dependencies` key — add none. Tests run as `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`; `test:fast` adds `--test-skip-pattern=@slow`, so a test that lists processes or spawns a fake claude carries `@slow` in its name, as `tests/land-clean-procs.test.js` does.
- Every file starts `'use strict';`, four-space indent in `lib/` and `scripts/`, temp directories from `tests/tmp.js` (`tmp('<prefix>-')`), never the system temp.
- `tests/source.test.js:144` — every exported name must be imported by some file (a test counts). `SECTIONS` is imported by `tests/task-card-schema.test.js`; `reapLines` by `scripts/task.js` through `const { reapLines } = require('./land.js')`.
- `lib/taskcard.js` `cardMd` ends with `.replace(/(\d):(?=\d)/g, '$1∶')`: the card carries no `HH:MM` (`tests/card-md.test.js:72`, `:118`). The new line is `land: not recorded` — no digits.
- `tests/card-md.test.js:68` pins the card's headings `['## 要求', '## 決定', '## 各站', '## 攔截', '## Commit', '## 檔案']` in that order: `SECTIONS` lists exactly these six, in this order, and `cardMd` is not reordered.
- Old cards stay readable: `lib/gatepage.js:172` `parseCardMd` reads sections by `##` heading (`cardSections`, `:130`) and ignores lines above the first one, so the new head line changes nothing it returns. `lib/gatepage.js` is not modified.
- `tests/task-down-land.test.js:31` pins the reminder line exactly — `land: not recorded — task.js land never ran, so nothing says the branch was merged or pushed; check git status and git log before you leave` — so it is kept verbatim and the card lines go after it.
- `tests/skill-size.test.js:21` caps `skills/fankeel-land/SKILL.md` at 34900 bytes; it is 34809 at eb7009bb5, so Task 3's **Processes.** sentence adds at most 91 bytes (the one below adds 74). `tests/cite-check.test.js:244` pins `every process under this session's claude process` and `tests/stall-skill.test.js:62-65` pins three phrases of the same paragraph: they are kept verbatim.
- `tests/land-clean-procs.test.js:245` pins `^no worktree — nothing to clean\nclosed <pid> ` for a task with no `land` field: in `land.js clean` an unlanded task's closing lines go after `procLines`, never before. A landed task keeps today's order (closing first), as `skills/fankeel-land/SKILL.md:504` says.
- `lib/suite.js:300-302` names the env var a parent `node --test` sets: `NODE_TEST_CONTEXT`. `reapLines` lists nothing while it is set unless `FANKEEL_REAP_UNDER_TEST` is `1`: seven test files (`tests/station.test.js`, `tests/task-control.test.js` and five `tests/station-*.test.js`) write a `sessions/<process.pid>.json` row and run `down`, and the test process would then stand in for claude.
- `tests/contract.test.js:359` counts the `.md` files of the reference buckets and wants `docs/README.md` to say that many `pages` in words (now `Thirty-nine pages`, `docs/README.md:9`). The new reference page makes forty, so Task 1 changes `docs/README.md:9` to `Forty pages` (`forty` is the last word of `WORDS`, `:365`) and adds the page's index row in the same commit.
- Reference pages carry `status`, `last_verified`, `source_of_truth` frontmatter (`docs/90-agent/reference/registry.md:1-5`).
- Commit subjects follow the repo's `feat:` / `fix:` / `docs:` / `test:` prefixes (`git log`).

## Risks

- `fileClosing` now runs in `land.js clean` for a task with no `land` field and commits `card.md` into the project repo — nine test files run `land.js clean` (`tests/land.test.js`, `tests/land-worktree-remove.test.js`, `tests/land-branch.test.js`, `tests/land-sweep.test.js`, `tests/card-route-e2e.test.js`, `tests/land-clean-procs.test.js`, `tests/plantasks-workflow.test.js`, `tests/render-a11y.test.js`, `tests/verify-map-wiring.test.js`); one that counts commits on main or checks `git status` after clean would change — Task 2 — runs those nine before its own edit to `scripts/land.js` and again after; a test that breaks gets the unlanded card skipped where `data.route` lacks `land`, never an edit to the other file.
- `require('./land.js')` from `scripts/task.js` could form a require cycle through `scripts/commit.js` or `scripts/residue.js` — Task 3 — the require sits inside the function body, so it loads only at call time; Task 3 runs `node -e "require('./scripts/task.js')"` from the repo root after the edit.
- `reapLines` under a real session closes everything under the session's claude process except land's own ancestors, its first-30-second children, a station serve and a tune serve not naming the build dir — including a background loop the user still wanted after `down` — Task 3 — this is the land-21 entry's stated direction (「`land.js clean` 與 `task.js down` 照帳把程序樹整棵關掉」); the lines are printed, so the user sees what went.
- Which sections are `default` and which `folded` is this plan's call, not the user's: `要求`, `決定`, `Commit` shown; `各站`, `攔截`, `檔案` folded (land-23 says gate Q&A and intercept counts fill most of the card, and asks what changed to be visible) — Task 1 — the plan gate shows it; a different split changes only the `shown` values in both files.

## Task 1: Card schema table and the `land: not recorded` head line

**Files:**
- Modify: `lib/taskcard.js` — add `SECTIONS`, add `landed` to `cardInputs`, print `land: not recorded` in `cardMd` when `landed === false`, export `SECTIONS`
- Modify: `docs/90-agent/reference/task-card.md` — new page: one row per section
- Modify: `docs/README.md:9` — `Thirty-nine pages` to `Forty pages`, and the page's row in the index table after the `todo.md` row (`:51`)
- Read: `tests/contract.test.js:359` — counts the reference buckets' pages against that sentence
- Read: `docs/90-agent/todo/land-23.md` — the entry the page's `## Not yet on the card` points at
- Read: `lib/gatepage.js` — `parseCardMd` (`:172`), which the test runs over a new and an old card
- Read: `tests/card-md.test.js` — the headings it pins (`:68`), which `SECTIONS` must match
- Test: `tests/task-card-schema.test.js`

**Interfaces:**
- Consumes: none
- Produces: `SECTIONS: { heading: string, by: string, when: string, required: boolean, shown: 'default' | 'folded' }[]` from `lib/taskcard.js`; `cardInputs(...)` result gains `landed: boolean` (`Boolean(d.land)`); `cardMd(c)` prints the line `land: not recorded` under the head line when `c.landed === false`, and nothing new when `landed` is `true` or absent.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/task-card-schema.test.js`, write:

```js
'use strict';
// land-23 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): the card
// schema page has one row per section of lib/taskcard.js SECTIONS, in order,
// with the same producer, timing, required and shown values; cardMd prints
// exactly those headings; a card marked `land: not recorded` parses as an old one.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SECTIONS, cardMd } = require('../lib/taskcard.js');
const { parseCardMd } = require('../lib/gatepage.js');

const PAGE = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'task-card.md');

// The schema table's body rows: `| `## <heading>` | by | when | yes/no | default/folded |`.
function rows() {
    return fs.readFileSync(PAGE, 'utf8').split(/\r?\n/)
        .filter((l) => /^\| `## /.test(l))
        .map((l) => l.slice(1, l.lastIndexOf('|')).split('|').map((c) => c.trim()))
        .map((c) => ({ heading: c[0].replace(/^`## /, '').replace(/`$/, ''), by: c[1], when: c[2], required: c[3], shown: c[4] }));
}

const INPUT = {
    task: '卡片格式', ask: '照 schema 寫', tasks: 2,
    decisions: [{ stage: 'design', question: '照這個切分嗎？', answer: 'Go (Recommended)' }],
    rows: [], intercepts: { total: 0, byRule: [] },
    commits: [{ sha: 'abc1234', subject: 'feat: schema' }], files: ['lib/taskcard.js'],
};

test('the schema page has one row per SECTIONS entry, in order, with the same values', () => {
    const got = rows();
    assert.equal(got.length, SECTIONS.length, 'rows on the page');
    SECTIONS.forEach((s, i) => {
        assert.equal(got[i].heading, s.heading, 'row ' + (i + 1) + ' heading');
        assert.equal(got[i].by, s.by, s.heading + ': produced by');
        assert.equal(got[i].when, s.when, s.heading + ': when');
        assert.equal(got[i].required, s.required ? 'yes' : 'no', s.heading + ': required');
        assert.equal(got[i].shown, s.shown, s.heading + ': shown');
    });
});

test('every SECTIONS entry is complete, and shown is default or folded', () => {
    for (const s of SECTIONS) {
        for (const k of ['heading', 'by', 'when']) assert.ok(typeof s[k] === 'string' && s[k].length > 0, s.heading + ': ' + k);
        assert.equal(typeof s.required, 'boolean', s.heading + ': required');
        assert.ok(['default', 'folded'].includes(s.shown), s.heading + ': shown ' + s.shown);
        assert.doesNotMatch(s.by + s.when, /\|/, s.heading + ': a cell with a pipe breaks the table');
    }
});

test('cardMd prints exactly the SECTIONS headings, in order', () => {
    const heads = cardMd(INPUT).split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3));
    assert.deepEqual(heads, SECTIONS.map((s) => s.heading));
});

test('landed false prints `land: not recorded` under the head; true or absent prints nothing new', () => {
    const marked = cardMd(Object.assign({}, INPUT, { landed: false }));
    assert.match(marked, /^總耗時：\S+　拆出任務：2 個\n\nland: not recorded\n\n## 要求$/m);
    assert.doesNotMatch(cardMd(Object.assign({}, INPUT, { landed: true })), /land: not recorded/);
    assert.doesNotMatch(cardMd(INPUT), /land: not recorded/);
});

test('a card marked land: not recorded parses the same as an old card', () => {
    const old = parseCardMd(cardMd(INPUT));
    const marked = parseCardMd(cardMd(Object.assign({}, INPUT, { landed: false })));
    assert.deepEqual(marked, old);
    assert.equal(marked.title, '卡片格式');
    assert.equal(marked.ask, '照 schema 寫');
    assert.equal(marked.split, 2);
});
```

2. Run it and watch it fail.

```sh
node --test tests/task-card-schema.test.js
```

Expected: fails — `SECTIONS` is undefined (`TypeError` reading `length`) and the page does not exist (`ENOENT`).

3. Write the minimal implementation.

In `lib/taskcard.js`, directly above the comment `// The card, in the shape the 2026-11-12 batch index's 共用介面 table fixes.` (currently `:287`), add:

```js
// land-23: the card's sections, one row each, in the order cardMd prints them.
// docs/90-agent/reference/task-card.md carries the same rows and
// tests/task-card-schema.test.js holds the two together. `shown` is what a
// reader puts on the first screen (`default`) or behind a fold (`folded`);
// every section is always written, 無 where it has nothing.
const WHEN = 'task.js land; land.js clean; task.js down at land';
const SECTIONS = [
    { heading: '要求', by: 'record.fields.ask (record.js write), else the task name', when: WHEN, required: true, shown: 'default' },
    { heading: '決定', by: 'handoff.answeredOf: each answered gate, question and answer', when: WHEN, required: true, shown: 'default' },
    { heading: '各站', by: 'stageRows: registry moves, spend and burn', when: WHEN, required: true, shown: 'folded' },
    { heading: '攔截', by: 'intercepts.summary for task-<stamp>', when: WHEN, required: true, shown: 'folded' },
    { heading: 'Commit', by: 'git log by the Fankeel-Task trailer', when: WHEN, required: true, shown: 'default' },
    { heading: '檔案', by: 'git log --name-only by the same trailer', when: WHEN, required: true, shown: 'folded' },
];
```

In `lib/taskcard.js` `cardInputs`, in the returned object, after `gap: gapOf(d.land),` add:

```js
        // land-23: false for a card written before task.js land recorded the land (task.js down, land.js clean).
        landed: Boolean(d.land),
```

In `lib/taskcard.js` `cardMd`, replace the line

```js
    const out = ['# 任務卡：' + flat(c.task), '', '總耗時：' + span(total) + '　拆出任務：' + tasks, ''];
```

with, in `lib/taskcard.js`:

```js
    const out = ['# 任務卡：' + flat(c.task), '', '總耗時：' + span(total) + '　拆出任務：' + tasks, ''];
    // land-23: a card written with no land record says so once, above the first section.
    if (c.landed === false) out.push('land: not recorded', '');
```

In `lib/taskcard.js`, replace the export line

```js
module.exports = { cardOf, linesOf, find, cardFor, settled, persist, stageRows, cardInputs, cardMd };
```

with, in `lib/taskcard.js`:

```js
module.exports = { cardOf, linesOf, find, cardFor, settled, persist, stageRows, cardInputs, cardMd, SECTIONS };
```

In `docs/90-agent/reference/task-card.md`, write:

```md
---
status: current
last_verified: 2026-11-26
source_of_truth: lib/taskcard.js, scripts/record.js, scripts/task.js, scripts/land.js, lib/gatepage.js
---

# The task card, section by section

`card.md` is what a finished task leaves in its records directory
(`docs/90-agent/records/task-<stamp>/card.md`): `lib/taskcard.js` `cardMd`
composes it from `cardInputs`, and `scripts/record.js` `fileClosing` writes and
commits it. This page is its schema; `lib/taskcard.js` `SECTIONS` holds the same
rows and `tests/task-card-schema.test.js` fails when the two disagree.

## When a card is written

- `task.js land` — the land is recorded, then the card is written and committed.
- `land.js clean` — written again, so a land report written after `task.js land` is filed too; only what changed is said.
- `task.js down` at land on a route holding `land`, when `task.js land` never ran — the card is still written, and its head carries the line `land: not recorded`. `land.js clean` on such a task does the same and says `record: land not recorded — card written without it`. Neither blocks the stand-down.

## Above the sections

- `# 任務卡：<task>` — the task name.
- `總耗時：<span>　拆出任務：<n> 個` — the sum of the stage rows, and the task count from the plan report (`無` with no plan stage, `讀不到` when the report cannot be read).
- `land: not recorded` — only on a card written with no land record.

## Sections

`shown` is what a reader of the card puts on the first screen (`default`) or behind a fold (`folded`). Every section is always written; one with nothing in it says `無`.

| section | produced by | when | required | shown |
|---|---|---|---|---|
| `## 要求` | record.fields.ask (record.js write), else the task name | task.js land; land.js clean; task.js down at land | yes | default |
| `## 決定` | handoff.answeredOf: each answered gate, question and answer | task.js land; land.js clean; task.js down at land | yes | default |
| `## 各站` | stageRows: registry moves, spend and burn | task.js land; land.js clean; task.js down at land | yes | folded |
| `## 攔截` | intercepts.summary for task-<stamp> | task.js land; land.js clean; task.js down at land | yes | folded |
| `## Commit` | git log by the Fankeel-Task trailer | task.js land; land.js clean; task.js down at land | yes | default |
| `## 檔案` | git log --name-only by the same trailer | task.js land; land.js clean; task.js down at land | yes | folded |

## Old cards

Cards written before this page are not rewritten. `lib/gatepage.js` `parseCardMd` reads any card by its `##` headings and ignores the lines above the first one, so an old card and one carrying `land: not recorded` read the same.

## Not yet on the card

The board diagram of what changed, a risk-graded evidence section and the design-redo count wait for the board-diagram task (`docs/90-agent/todo/land-23.md`).
```

In `docs/README.md`, replace the line

```md
Thirty-nine pages, one question each. The front page has install, update and
```

with, in `docs/README.md`:

```md
Forty pages, one question each. The front page has install, update and
```

In `docs/README.md`, directly below the row

```md
| What a TODO entry file holds, what each heading is waiting for, and how an entry is opened and closed | [todo.md](90-agent/reference/todo.md) |
```

add, in `docs/README.md`:

```md
| What a task card holds, section by section — who writes each, when, and which a reader folds — and when a card is written | [task-card.md](90-agent/reference/task-card.md) |
```

4. Run it and watch it pass, with the card tests and the page count beside it.

```sh
node --test tests/task-card-schema.test.js tests/card-md.test.js tests/taskcard.test.js tests/contract.test.js
```

Expected: all pass — `the index says as many pages as docs/ has` included.

5. Commit.

```sh
git add lib/taskcard.js docs/90-agent/reference/task-card.md docs/README.md tests/task-card-schema.test.js
git commit -m "feat: task card schema table and the land: not recorded head line"
```

## Task 2: `task.js down` and `land.js clean` write the card with no land record

**Files:**
- Modify: `scripts/task.js:1721-1775` — `cmdDown`'s unlanded branch calls `record.js fileClosing`
- Modify: `scripts/land.js` — `closingLines` no longer returns early on a missing `land` field; `clean` puts an unlanded task's closing lines after `procLines`
- Read: `scripts/record.js` — `fileClosing` (`:764`), called as it is
- Read: `lib/handoff.js` — `dirFor`, where the card is written
- Read: `tests/task-down-land.test.js` — the reminder line it pins (`:31`)
- Test: `tests/down-card.test.js`

**Interfaces:**
- Consumes: `cardInputs(...).landed` and the `land: not recorded` head line from Task 1
- Produces: `task.js down` output gains `record: <records>/task-<stamp>/card.md committed` (and the other `fileClosing` lines) after the reminder; `land.js clean` on a task with no `land` field prints `record: land not recorded — card written without it` followed by the `fileClosing` lines, after the process lines.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Run the nine files that run `land.js clean`, before any edit, and keep the result.

```sh
node --test tests/land.test.js tests/land-worktree-remove.test.js tests/land-branch.test.js tests/land-sweep.test.js tests/card-route-e2e.test.js tests/land-clean-procs.test.js tests/plantasks-workflow.test.js tests/render-a11y.test.js tests/verify-map-wiring.test.js
```

2. Write the failing test.

In `tests/down-card.test.js`, write:

```js
'use strict';
// land-23 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): a task
// stood down at land without task.js land still gets its card, marked
// `land: not recorded`, and land.js clean on such a task writes it too. Said,
// never blocking; with a land record, down writes no card.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-downcard-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const { dirFor } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const MINE = 'bbbbbbbb-4444-4444-8444-444444444444';
const STARTED = '2026-11-26T01:00:00.000Z';
const SLUG = 'task-20261126T010000';
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function repo(over) {
    const dir = tmp('fankeel-downcard-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
    const sessions = path.join(dir, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const data = Object.assign({
        task: 'card on down', claims: [], route: ['build', 'verify', 'land'], stage: 'land',
        active: true, started: STARTED, updated: new Date(Date.now() - 60e3).toISOString(),
    }, over);
    fs.writeFileSync(path.join(sessions, MINE + '.json'), JSON.stringify(data, null, 2) + '\n');
    return { dir, data };
}
const down = (dir) => execFileSync(process.execPath, [TASK, 'down', '--session', MINE, '--root', dir, '--claude-dir', CFG],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
const COMMITTED = new RegExp('^record: docs/records/' + SLUG + '/card\\.md committed$', 'm');

test('down at land with no land record writes and commits the card, marked land: not recorded', () => {
    const { dir, data } = repo({});
    const out = down(dir);
    assert.match(out, /^land: not recorded — task\.js land never ran/m);
    assert.match(out, COMMITTED);
    assert.ok(out.indexOf('land: not recorded — task.js land never ran') < out.search(COMMITTED), 'the reminder comes first');
    const card = fs.readFileSync(path.join(dirFor(dir, data), 'card.md'), 'utf8');
    assert.match(card, /^# 任務卡：card on down$/m);
    assert.match(card, /^land: not recorded$/m);
    const filed = fs.readFileSync(path.join(dir, 'docs', 'records', SLUG, 'card.md'), 'utf8');
    assert.equal(filed, card);
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'docs: ' + SLUG + ' task card');
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8')).active, false);
});

test('down with a land record writes no card', () => {
    const { dir, data } = repo({ land: { integration: 'keep', at: new Date(Date.now() - 30e3).toISOString() } });
    const out = down(dir);
    assert.doesNotMatch(out, /^record: /m);
    assert.equal(fs.existsSync(path.join(dirFor(dir, data), 'card.md')), false);
});

test('down off land writes no card', () => {
    const { dir, data } = repo({ stage: 'build' });
    assert.doesNotMatch(down(dir), /^record: /m);
    assert.equal(fs.existsSync(path.join(dirFor(dir, data), 'card.md')), false);
});

test('land.js clean on a task with no land record writes the card after the process lines @slow', () => {
    const { dir, data } = repo({});
    const res = land.main(['clean', '--session', MINE, '--root', dir]);
    assert.equal(res.code, 0, res.text);
    assert.match(res.text, /^no worktree — nothing to clean\n/);
    assert.match(res.text, /^record: land not recorded — card written without it$/m);
    assert.match(res.text, COMMITTED);
    const said = res.text.split('\n');
    const at = said.indexOf('record: land not recorded — card written without it');
    assert.ok(said.slice(1, at).every((l) => !/^record: /.test(l)), 'no record line before the process lines');
    assert.match(fs.readFileSync(path.join(dirFor(dir, data), 'card.md'), 'utf8'), /^land: not recorded$/m);
});
```

3. Run it and watch it fail.

```sh
node --test tests/down-card.test.js
```

Expected: the first and fourth tests fail — no `record:` line, no `card.md`; the second and third pass.

4. Write the minimal implementation.

In `scripts/task.js` `cmdDown`, replace

```js
    if (unlanded) {
        lines.push('land: not recorded — task.js land never ran, so nothing says the branch was merged or pushed;'
            + ' check git status and git log before you leave');
    }
```

with, in `scripts/task.js`:

```js
    if (unlanded) {
        lines.push('land: not recorded — task.js land never ran, so nothing says the branch was merged or pushed;'
            + ' check git status and git log before you leave');
        // land-23: the card is written anyway, marked `land: not recorded` (lib/taskcard.js cardMd). Said, never blocking.
        try {
            const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
            for (const l of require('./record.js').fileClosing({ root, projectRoot, sessionId: id, data })) lines.push(l);
        } catch (e) { lines.push('record: card not written — ' + e.message); }
    }
```

In `scripts/land.js`, replace the comment and function `closingLines`:

```js
// docs/99-archive/2026-11-12-todo-batch-design.md §4: land's report and answer may be written after
// `task.js land` filed the card, so they are filed again here, while the worktree holding them still exists.
// Only what changed is said. The card is a land product: a session `task.js land` never recorded files none.
function closingLines(root, sessionId, data) {
    if (!data || !data.land) return [];
```

with, in `scripts/land.js`:

```js
// docs/99-archive/2026-11-12-todo-batch-design.md §4: land's report and answer may be written after
// `task.js land` filed the card, so they are filed again here, while the worktree holding them still exists.
// Only what changed is said. land-23: a session `task.js land` never recorded still gets its card, marked
// `land: not recorded` (lib/taskcard.js cardMd), and says so first. Never blocking.
function closingLines(root, sessionId, data) {
    if (!data) return [];
    if (!data.land) return ['record: land not recorded — card written without it'].concat(fileLines(root, sessionId, data));
    return fileLines(root, sessionId, data);
}

function fileLines(root, sessionId, data) {
```

and leave the `try { … } catch (e) { … }` body that followed, and its closing `}`, as the body of `fileLines`.

In `scripts/land.js` `clean`, replace

```js
    const lines = closingLines(root, sessionId, at.data).concat(procLines(root, at.data, at.where, sessionId));
```

with, in `scripts/land.js`:

```js
    // A landed task's records are refiled before its processes close (fankeel-land **Processes.**); an unlanded
    // task's card comes after them, so the process lines still follow the first line.
    const procs = procLines(root, at.data, at.where, sessionId);
    const lines = at.data && at.data.land ? closingLines(root, sessionId, at.data).concat(procs) : procs.concat(closingLines(root, sessionId, at.data));
```

5. Run it and watch it pass, with the down and clean tests beside it.

```sh
node --test tests/down-card.test.js tests/task-down-land.test.js tests/land-clean-procs.test.js
```

Expected: all pass.

6. Run the nine `land.js clean` files from step 1 again; every file green in step 1 is green now.

```sh
node --test tests/land.test.js tests/land-worktree-remove.test.js tests/land-branch.test.js tests/land-sweep.test.js tests/card-route-e2e.test.js tests/land-clean-procs.test.js tests/plantasks-workflow.test.js tests/render-a11y.test.js tests/verify-map-wiring.test.js
```

7. Commit.

```sh
git add scripts/task.js scripts/land.js tests/down-card.test.js
git commit -m "fix: task.js down and land.js clean write the card with no land record"
```

## Task 3: `task.js down` and a task with no worktree close the session's process tree

**Files:**
- Modify: `scripts/land.js` — add and export `reapLines(root, data, sessionId)`
- Modify: `scripts/task.js:1721-2270` — `cmdDown` calls `reapLines` for every stand-down; `cmdLand` calls it when the entry has no worktree
- Modify: `skills/fankeel-land/SKILL.md:504-521` — the **Processes.** paragraph names the two new paths
- Read: `tests/skill-size.test.js:21`, `tests/cite-check.test.js:244`, `tests/stall-skill.test.js:62` — the size cap and the phrases the paragraph keeps
- Read: `lib/reap.js` — `processes('*', fail)` and `descendants(procs, rootPid, exceptPids)`, reached through `procLines` as they are (共用介面)
- Read: `lib/live.js` — `runningSessions`, `running`, `liveConfigDir`
- Read: `tests/land-clean-procs.test.js` — the fake-claude pattern copied below
- Test: `tests/land-reap-down.test.js`

**Interfaces:**
- Consumes: `cmdDown` as Task 2 left it (the unlanded branch and its card lines)
- Produces: `reapLines(root: string, data: object, sessionId: string) → string[]` from `scripts/land.js` — `[]` with no entry, under `node --test` unless `FANKEEL_REAP_UNDER_TEST=1`, or with no live claude process for the session; otherwise `procLines`'s lines (`closed <pid> <cmd>`, `left <pid> <age> <cmd>…`, `process tree not closed: …`). `task.js down` prints them after the card lines; `task.js land` prints them after `closing` when `worktreeOf(data)` is null.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/land-reap-down.test.js`, write:

```js
'use strict';
// land-21 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): the
// process tree under the session's claude process goes at `task.js down`, and
// at `task.js land` for a task with no worktree, which never runs land.js
// clean. What claude started at boot, and claude itself, stay.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-reapdown-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const registry = require('../lib/registry.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'cccccccc-5555-4555-8555-555555555555';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
const ENV = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG, FANKEEL_REAP_UNDER_TEST: '1', FANKEEL_BOOT_MS: '1500' });
const task = (dir, args) => execFileSync(process.execPath, [TASK, ...args, '--session', A, '--root', dir, '--claude-dir', CFG],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: ENV });

// A repo with worktree off, and a bounded task started in it.
function started() {
    const dir = tmp('fankeel-reapdown-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'false' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    task(dir, ['start', '--task', 'reap on down', '--class', 'bounded']);
    return dir;
}

// A fake claude: one child at boot (an MCP server's place), and once `go`
// exists, one long-running child (a test or background shell left running).
const FAKE_CLAUDE = [
    "'use strict';",
    "const fs = require('node:fs');",
    "const path = require('node:path');",
    "const { spawn } = require('node:child_process');",
    'const dir = process.argv[2];',
    "const opt = { stdio: 'ignore', windowsHide: true };",
    "const idle = (mark) => spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', mark], opt);",
    "const pids = { mcp: idle('mcp-stand-in').pid };",
    'const wait = setInterval(() => {',
    "    if (!fs.existsSync(path.join(dir, 'go'))) return;",
    '    clearInterval(wait);',
    "    pids.work = idle('left-running').pid;",
    "    fs.writeFileSync(path.join(dir, 'pids.json'), JSON.stringify(pids));",
    '}, 100);',
    'setInterval(() => {}, 1000);',
].join('\n');

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return false; } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (ok, what) => {
    for (let i = 0; i < 100; i++) {
        if (ok()) return;
        await pause(100);
    }
    throw new Error('timed out waiting for ' + what);
};

// Starts the fake claude, points the entry at it, waits past its boot window, starts the work.
async function claudeFor(dir) {
    const helpers = tmp('fankeel-reapdown-fake-');
    fs.writeFileSync(path.join(helpers, 'fake-claude.js'), FAKE_CLAUDE);
    const claude = spawn(process.execPath, [path.join(helpers, 'fake-claude.js'), helpers], { windowsHide: true, stdio: 'ignore' });
    await pause(500);
    assert.ok(registry.update(dir, A, (d) => { d.pid = claude.pid; d.updated = new Date().toISOString(); delete d.key; }));
    await pause(2000);
    fs.writeFileSync(path.join(helpers, 'go'), '');
    await until(() => fs.existsSync(path.join(helpers, 'pids.json')), 'the fake claude to start its work');
    await pause(500);
    return { claude, pids: JSON.parse(fs.readFileSync(path.join(helpers, 'pids.json'), 'utf8')) };
}
const killAll = (pids) => { for (const pid of pids) { try { process.kill(pid, 'SIGKILL'); } catch (e) { /* already gone */ } } };

test('task.js down closes the tree under the session claude process and leaves its boot child @slow', async () => {
    const dir = started();
    const { claude, pids } = await claudeFor(dir);
    try {
        const out = task(dir, ['down']);
        assert.match(out, /^fankeel — stood down: reap on down$/m);
        assert.match(out, new RegExp('^closed ' + pids.work + ' ', 'm'));
        assert.doesNotMatch(out, new RegExp('^closed (' + [pids.mcp, claude.pid].join('|') + ') ', 'm'));
        await until(() => !alive(pids.work), 'the work process to end');
        assert.equal(alive(pids.mcp), true, 'the boot child was closed');
        assert.equal(alive(claude.pid), true, 'claude was closed');
    } finally {
        killAll([pids.work, pids.mcp, claude.pid]);
    }
});

test('task.js land on a task with no worktree closes the same tree @slow', async () => {
    const dir = started();
    const { claude, pids } = await claudeFor(dir);
    try {
        const out = task(dir, ['land', 'keep']);
        assert.match(out, /^fankeel — land: keep/m);
        assert.match(out, new RegExp('^closed ' + pids.work + ' ', 'm'));
        await until(() => !alive(pids.work), 'the work process to end');
        assert.equal(alive(pids.mcp), true, 'the boot child was closed');
        assert.equal(alive(claude.pid), true, 'claude was closed');
    } finally {
        killAll([pids.work, pids.mcp, claude.pid]);
    }
});

test('task.js down with no live claude process lists no processes', () => {
    const dir = started();
    assert.ok(registry.update(dir, A, (d) => { d.pid = 2147483646; }));
    const out = task(dir, ['down']);
    assert.doesNotMatch(out, /^(closed|left) \d+ /m);
    assert.doesNotMatch(out, /^process tree not closed/m);
});
```

2. Run it and watch it fail.

```sh
node --test tests/land-reap-down.test.js
```

Expected: the two `@slow` tests fail — no `closed <pid>` line; the third passes.

3. Write the minimal implementation.

In `scripts/land.js`, directly below the closing `}` of `procLines`, add:

```js
// land-21 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): task.js
// down, and task.js land on a task with no worktree — which never runs
// land.js clean — close the same tree with procLines. Nothing is listed while
// this session has no live claude process, nor under node --test unless
// FANKEEL_REAP_UNDER_TEST is 1: a test that writes a sessions/ row for its
// own pid would stand in for claude and lose its own children.
function reapLines(root, data, sessionId) {
    if (!data) return [];
    if (process.env.NODE_TEST_CONTEXT && process.env.FANKEEL_REAP_UNDER_TEST !== '1') return [];
    const configDir = data.configDir || live.liveConfigDir();
    const row = (live.runningSessions(configDir) || []).find((r) => r.sessionId === sessionId);
    if (!live.running(row ? row.pid : Number(data.pid))) return [];
    const wt = worktreeOf(data);
    return procLines(root, data, wt ? path.resolve(root, wt.path) : undefined, sessionId);
}
```

In `scripts/land.js`, replace

```js
module.exports = { main };
```

with, in `scripts/land.js`:

```js
module.exports = { main, reapLines };
```

In `scripts/task.js` `cmdDown`, directly above `if (waiters.length) {`, add:

```js
    // land-21: the processes this session started go with the task (land.js reapLines). Said, never blocking.
    try {
        const { reapLines } = require('./land.js');
        for (const l of reapLines(root, data, id)) lines.push(l);
    } catch (e) { lines.push('processes: not closed — ' + e.message); }
```

In `scripts/task.js` `cmdLand`, directly above the comment `// neighbour-waiter: land is where a holder's fix reaches main, so who`, add:

```js
    // land-21: a task with no worktree never runs land.js clean, so its
    // processes go here (land.js reapLines). Said, never blocking.
    let reaped = '';
    if (!worktreeOf(data)) {
        try {
            const { reapLines } = require('./land.js');
            reaped = reapLines(root, data, id).map((l) => NL + l).join('');
        } catch (e) { reaped = NL + 'processes: not closed — ' + e.message; }
    }
```

In `scripts/task.js` `cmdLand`, replace the return line

```js
    return 'fankeel — land: ' + said + (opts.push === true ? ', push' : opts.push === false ? ', no push' : '') + reds + asBase + swept + closing + waiting + distance + worktrees;
```

with, in `scripts/task.js`:

```js
    return 'fankeel — land: ' + said + (opts.push === true ? ', push' : opts.push === false ? ', no push' : '') + reds + asBase + swept + closing + reaped + waiting + distance + worktrees;
```

In `skills/fankeel-land/SKILL.md`, replace the last line of the **Processes.** paragraph

```md
it runs; they are not processes, and no script sees them.
```

with, in `skills/fankeel-land/SKILL.md`:

```md
it runs; they are not processes, and no script sees them. `task.js down`, and `task.js land` with no worktree, close the same tree.
```

4. Check the require has no cycle, then run the tests and watch them pass.

```sh
node -e "require('./scripts/task.js'); require('./scripts/land.js').reapLines(null)"
node --test tests/land-reap-down.test.js tests/down-card.test.js tests/task-down-land.test.js tests/land-clean-procs.test.js tests/task-control.test.js tests/source.test.js tests/skill-size.test.js tests/cite-check.test.js tests/stall-skill.test.js
```

Expected: the first prints nothing and exits 0; all tests pass.

5. Commit.

```sh
git add scripts/land.js scripts/task.js skills/fankeel-land/SKILL.md tests/land-reap-down.test.js
git commit -m "feat: task.js down and a task with no worktree close the session's process tree"
```

## Coverage

| promise | task |
|---|---|
| land-23 「任務卡｜格式、架構圖、分層」, the user's pick 先修 bug 與格式表: | Task 1, Task 2 |
| A card schema, `docs/90-agent/reference/task-card.md`: one row per section — who produces it, when, required or not, shown by default or folded. A test checks each row against `lib/taskcard.js`'s sections. | Task 1 |
| `task.js down` on a task whose route holds `land` and that has no land record writes the card too, marked `land: not recorded` (`scripts/task.js:1761`), and `scripts/land.js:296`'s early return on a missing land record is loosened so the card still gets written. Still said, never blocking. | Task 2 (the early return is `closingLines`, now `scripts/land.js:389`) |
| Old cards stay readable (`lib/gatepage.js:233`). | Task 1 (parse test over a marked and an old card) |
| Out of scope this round, left in the entry: the board diagram, the risk-graded evidence section, the design-redo count, the user approving a real card. The entry stays open with its body cut to those, timing unchanged (after the board-diagram task). | struck — no code; the entry's body is cut at land through `record.js write` (index: groups close entries at land), and the schema page's `## Not yet on the card` names the three |
| land-21 「land｜自己開的程序沒收」: the process-tree reap landed (be8d689d5, `scripts/land.js:130`); add the two paths it does not cover — `task.js down` and a task with no worktree — each with a test, then close. | Task 3 (the land skill's **Processes.** paragraph says so too; close at land through `record.js write`) |
| `down` writes a card — a test in §4 runs `down` on an unlanded task and finds the card | Task 2 |
