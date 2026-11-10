---
status: current
last_verified: 2026-11-10
---

# 巡檢 B 組：station 與 gate 頁 Implementation Plan

**Goal:** stage agent 的報告和 gate hook 讀同一棵樹；plan、verify、audit 三站的 gate 頁（桌面與手機）也畫出報告和 AI 的決策；305px 真頁面不再橫向捲動；兩處讀不到文案與弱色補完。
**Architecture:** `hooks/gate.js` 在讀 gate 之前把 worktree 裡較新的報告複製回主樹路徑。`lib/gatereport.js` 讓 plan、verify、audit 也有報告可讀，並從 plan 檔讀出劃掉的項目、風險與派工理由；`assets/station/gate-tab.js` 對每一站畫出 gate 的 `plain` 四欄，三個新站各畫自己的報告。手機 `phone.json` 帶 `gate.plain`，關卡 pane 畫出來。305px 用 `tests/fixtures/focus-station.js` 起一個真 station，逐頁量。
**Tech Stack:** Node >=22.13，`node --test`，無依賴；瀏覽器測試靠 `FANKEEL_BROWSER` 指到 chrome.exe 完整路徑並加 `--session`，否則整套失敗或靜默不跑。
**Spec:** ../records/task-20261109T235742/survey.md

## Global Constraints

Generated 2026-11-10 from `node F:/ymlab/fankeel-dist/scripts/map.js` (`.fankeel/map.md`, HEAD 9752f929d), `CONTRIBUTING.md` (this repository has no `CLAUDE.md` and no `AGENTS.md`), `package.json` and the tests.

- Node `"engines": { "node": ">=22.13" }`; `package.json` has no `dependencies`, so none may be added.
- Tests run as `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` skips `@slow`. Browser tests are tagged `@slow` and skip when `findBrowser()` finds nothing; set `FANKEEL_BROWSER` to chrome.exe's full path (here `C:/Program Files/Google/Chrome/Application/chrome.exe`) and pass `--session`.
- `CONTRIBUTING.md`: "Every hook exits `0` on every path, including its own errors." A new file under `hooks/` needs an issue first; this plan adds none.
- `CONTRIBUTING.md`: "Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction." "Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it." This plan exports no new name from `lib/`.
- `CONTRIBUTING.md`: never hand-edit a file `station.js serve` writes; do not hand-edit version numbers (`scripts/version.js` moves them).
- Indentation: `hooks/`, `lib/`, `assets/` and `tests/station-*.test.js` use 4 spaces; `tests/gate*.test.js` use 2 spaces. Match the file being edited. `'use strict';` on every `.js`.
- `assets/station/gate-tab.js` is pure string building with no listener (`tests/station-gate-tab.test.js` "the gate tab adds no listener"); every `gv-` class it draws needs a rule in `station.css` (same file, "every gv- class drawn has a rule"). Reuse existing `gv-` classes.
- `tests/station-i18n.test.js` rule, applied to modules by `tests/station-module.js stringsLeft`: each CJK literal is the Chinese of a `loc()` call, each key has an English entry in `assets/station/i18n.js` with no CJK, and every English entry is used.
- `READ_CAP` 1500 lines (`lib/plantasks.js:387`): `assets/station/station.css` (2342 lines) must be edited by line range. `FILE_CAP` 3 `Modify:` entries per task.
- `tests/render.test.js:24` caps the injected block at 2400 bytes; this plan touches no rule text in `lib/stages.js`.
- `tests/station-reflow-305.test.js` asserts `@media (max-width:480px){[^@]*:root[data-style=keel] .mast{gap:4px}` in `station.css`; keep that rule.
- Group boundary (`2026-11-10-patrol-index.md`): no other group names these `Modify:` or `Test:` paths.

## Risks

- `hooks/gate.js` copies a file, and a hook must not wedge a gate — Task 1 — the copy is inside the existing `try`, runs only when the main-tree report is missing or older, and the test asserts a newer main-tree file is never overwritten.
- Adding a `plain` section to every stage's gate body could break assertions that count or match the existing survey, design, build and land output — Task 3 — run `tests/station-gate-tab.test.js` and `tests/station-gate-decisions.test.js` first; the section is emitted only when `gate.plain` holds a string.
- A plan report line `N. name — a, b` can carry ` — ` inside a name — Task 2 — `PLAN_TASK` takes the first ` — ` as the split; the test pins that.
- The 305px header fix is derived from one measurement (header needs about 307px of 305); a different block may survive once the label is hidden — Task 5 — the test's failure message names the page and block, and the task fixes what it names.
- The fixture station is killed, not stopped, so its scratch directory stays in the OS temp dir — Task 5 — acceptable; the test uses a fixed port 28893 distinct from every port in `.fankeel/render.json`.
- Phone gate pane text comes from the report's `plain`, which `plainProblem` already holds to the four-part shape — Task 4 — the model emits a line only for a key holding a non-empty string.

## Task 1: Gate hook adopts a report written in the task's worktree

**Files:**
- Modify: `hooks/gate.js` — `adoptWorktreeReport()` and one call in `main()`
- Read: `lib/handoff.js` — `handoffPath` / `dirFor` return `<root>/.fankeel/build/task-<stamp>/<stage>.md`; `CHECKOUT` only recognises `.claude/worktrees`, which is why a `.fankeel/worktrees/<id8>` task has no `checkout`
- Test: `tests/gate-worktree-report.test.js`

**Interfaces:**
- Consumes: `handoffPath(root, data, stage) → string|null` (lib/handoff.js); the session record's `worktree: { path, branch }` where `path` is relative to the registry root, forward slashes (`scripts/task.js openWorktree`)
- Produces: `adoptWorktreeReport(root, mine, file) → boolean` (file-local in hooks/gate.js, not exported)

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

Create `tests/gate-worktree-report.test.js`:

```js
'use strict';
// handoff-3: a task with its own `.fankeel/worktrees/<id8>` checkout has its stage
// agent write the report under the worktree, while hooks/gate.js reads the main
// tree. The gate was refused as "does not exist".
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const PLAIN = require('./plain-fixture.js');

const GATE = path.join(__dirname, '..', 'hooks', 'gate.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const STARTED = '2026-09-19T09:30:12.345Z';
const TASK = 'task-20260919T093012';
const WT = '.fankeel/worktrees/aaaaaaaa';
const QUESTIONS = [{ question: 'Survey -> Design | fankeel : t，survey 的結論可以進 design 嗎？', header: '→Design', multiSelect: false, options: [{ label: 'Go to Design', description: 'a' }, { label: 'Stay in Survey', description: 'b' }, { label: '暫停', description: 'c' }] }];

function seed() {
  const root = tmp('fankeel-gate-wt-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'true' }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify({
    task: 'worktree report', stage: 'survey', route: ['survey', 'design'], active: true, started: STARTED,
    updated: STARTED, configDir: tmp('fankeel-cfg-'), worktree: { path: WT, branch: 'fk/aaaaaaaa' },
  }));
  return root;
}

function report(dir) {
  const file = path.join(dir, TASK, 'survey.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const ticks = '`'.repeat(3);
  fs.writeFileSync(file, '# report\n\n' + ticks + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: QUESTIONS, next: 'n' }) + '\n' + ticks + '\n');
  return file;
}

function ask(root) {
  return execFileSync(process.execPath, [GATE], {
    input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions: JSON.parse(JSON.stringify(QUESTIONS)) } }),
    encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
  }).trim();
}

test('a report written only in the worktree is copied to the main tree and the gate goes out', () => {
  const root = seed();
  report(path.join(root, WT, '.fankeel', 'build'));
  const main = path.join(root, '.fankeel', 'build', TASK, 'survey.md');
  assert.equal(ask(root), '');
  assert.ok(fs.existsSync(main), 'survey.md now beside where await and the gate hook read');
});

test('a main-tree report newer than the worktree copy is left alone', () => {
  const root = seed();
  const twin = report(path.join(root, WT, '.fankeel', 'build'));
  const main = report(path.join(root, '.fankeel', 'build'));
  fs.writeFileSync(main, fs.readFileSync(main, 'utf8') + '\nnewer\n');
  const old = new Date(Date.now() - 3600e3);
  fs.utimesSync(twin, old, old);
  ask(root);
  assert.match(fs.readFileSync(main, 'utf8'), /newer/);
});

test('no report in either tree is still refused', () => {
  const out = JSON.parse(ask(seed()));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /survey\.md does not exist/);
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/gate-worktree-report.test.js
```
Expected: the first test fails (the gate is denied with `survey.md does not exist`); the other two pass.

- [ ] **Step 3: Write the minimal implementation**

In `hooks/gate.js`, above `function main(raw)`, add:

```js
// handoff-3: a task with a `.fankeel/worktrees/<id8>` checkout (`mine.worktree`)
// has its stage agent working there, and it writes its report to the same
// `.fankeel/build/task-*/` path inside that checkout; the controller, `await.js`
// and this hook read the main tree. When the worktree's copy is newer than the
// main tree's (or the main tree has none), it is copied over, so the gate is
// judged on the report the agent actually wrote. True when a copy was made.
function adoptWorktreeReport(root, mine, file) {
    const wt = mine && mine.worktree && typeof mine.worktree.path === 'string' ? mine.worktree.path : '';
    if (!wt || !file) return false;
    const rel = path.relative(path.resolve(root), path.resolve(file));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false;
    const twin = path.join(root, wt, rel);
    let from;
    try { from = fs.statSync(twin); } catch (e) { return false; }
    let to = null;
    try { to = fs.statSync(file); } catch (e) { /* the main tree has none yet */ }
    if (to && to.mtimeMs >= from.mtimeMs) return false;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.copyFileSync(twin, file);
    return true;
}
```

In `main()`, in the `try` block that sets `file`, change

In `hooks/gate.js`:

```js
        file = handoffPath(root, mine, mine.stage);
        if (controlled) { const read = stageGate(root, mine, file); idsWarning = read.warning; gate = read.gate; }
```

to

In `hooks/gate.js`:

```js
        file = handoffPath(root, mine, mine.stage);
        try { adoptWorktreeReport(root, mine, file); } catch (e) { /* housekeeping: the gate is judged on what is there */ }
        if (controlled) { const read = stageGate(root, mine, file); idsWarning = read.warning; gate = read.gate; }
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/gate-worktree-report.test.js tests/gate.test.js
```
Expected: all pass.

- [ ] **Step 5: Commit** — `fix: gate hook reads the report a worktree task wrote in its own checkout`

## Task 2: gatereport reads plan, verify and audit reports

**Files:**
- Modify: `lib/gatereport.js` — `KEYS`, `LISTS`, `parseReport`, new `planDecisions`, `read`
- Read: `lib/stages.js` — the plan, verify and audit `template` arrays this parses (plan: `<plan path> — <n> tasks`, `N. name — files`; verify: `- <claim> — held / did not hold`, `- docs:`, `- fixed here:`, `- adversary:`; audit: `- path:line — …`, `- path:line × path:line — …`, `adversary:`, `pairs disagree:`, `prompt lens:`, `routed:`, `clean:`)
- Test: `tests/gatereport-decisions.test.js`
- Test: `tests/gatereport.test.js` — the existing "no gate page reads as null" test at line 197 changes, because verify now has one

**Interfaces:**
- Consumes: `handoffPath(root, data, stage)`, `readGate(file)` (already imported)
- Produces: for `plan`, `parts.planPath: string`, `parts.taskCount: number`, `parts.tasks: [{ n, name, files: string[] }]`, `parts.constraints`, `parts.lint`, `parts.reviewer: string`, `parts.decisions: { tasks: [{ n, name, dispatch }], struck: [{ promise, why }], risks: string[] } | null`; for `verify`, `parts.claims: [{ what, held: boolean }]`, `parts.docs`, `parts.fixed`, `parts.adversary: string`; for `audit`, `parts.findings: [{ path, line, what, against? }]`, `parts.adversary`, `parts.pairs`, `parts.promptLens`, `parts.routed`, `parts.clean: string`. `read(root, data)` returns `{ stage, path, text, gate, parts }` for these three stages as it does for the other four; `gate.plain` is the gate block's `plain` object.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing tests**

Create `tests/gatereport-decisions.test.js`:

```js
'use strict';
// ready-1: plan, verify and audit had no gate page. Their reports now parse by the
// templates in lib/stages.js, and a plan's decisions are read from the plan file.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const { read, parseReport } = require('../lib/gatereport.js');

const STARTED = '2026-09-11T10:00:00.000Z';
const TASK = '.fankeel/build/task-20260911T100000';
const PLAN_REPORT = [
    'docs/plans/p.md — 2 tasks',
    '',
    '1. the reader — lib/a.js, tests/a.test.js',
    '2. the tab — assets/b.js',
    '',
    'constraints: 12 lines, from map.md',
    'lint: clean',
    'reviewer: clean',
    'then AskUserQuestion',
].join('\n');
const PLAN_FILE = [
    '# P', '', '## Risks', '- the cap moves — Task 2 — it checks first', '',
    '## Task 1: the reader', '**Dispatch:** implementer, sonnet — transcription.', '',
    '## Task 2: the tab', '**Dispatch:** implementer, opus — the tab has to be reasoned about.', '',
    '## Coverage', '', '| promise | task |', '|---|---|', '| a bullet | Task 1 |', '| the old tab | struck — the user dropped it |', '',
].join('\n');

test('a plan report parses to its task lines and its three check lines', () => {
    const p = parseReport('plan', PLAN_REPORT);
    assert.equal(p.planPath, 'docs/plans/p.md');
    assert.equal(p.taskCount, 2);
    assert.deepEqual(p.tasks[0], { n: 1, name: 'the reader', files: ['lib/a.js', 'tests/a.test.js'] });
    assert.deepEqual(p.tasks[1], { n: 2, name: 'the tab', files: ['assets/b.js'] });
    assert.equal(p.constraints, '12 lines, from map.md');
    assert.equal(p.lint, 'clean');
    assert.equal(p.reviewer, 'clean');
    assert.deepEqual(p.rest, []);
});

test('a verify report parses to its claims, held or not, and its docs, fixed and adversary lines', () => {
    const p = parseReport('verify', [
        '```', '$ node scripts/suite.js --fast', '24 pass, 0 fail', '```', '',
        '- the gate hook copies the report — held',
        '- the tab draws plan — did not hold',
        '- docs: none',
        '- fixed here: docs/x.md:3, docs-check clean',
        '- adversary: the copy never ran → build',
        'then AskUserQuestion',
    ].join('\n'));
    assert.deepEqual(p.claims, [{ what: 'the gate hook copies the report', held: true }, { what: 'the tab draws plan', held: false }]);
    assert.equal(p.docs, 'none');
    assert.equal(p.fixed, 'docs/x.md:3, docs-check clean');
    assert.equal(p.adversary, 'the copy never ran → build');
});

test('an audit report parses to findings, a pair finding and its keyed lines', () => {
    const p = parseReport('audit', [
        '- docs/a.md:4 — names a file that is gone',
        '- docs/a.md:9 × docs/b.md:2 — disagree on the cap; the code says 1500',
        '',
        'adversary: none', 'pairs disagree: docs/a.md × docs/b.md', 'prompt lens: 2', 'routed: Ready — the entry', 'clean: lib/ — nothing wrong',
        'then AskUserQuestion',
    ].join('\n'));
    assert.deepEqual(p.findings[0], { path: 'docs/a.md', line: 4, what: 'names a file that is gone' });
    assert.deepEqual(p.findings[1], { path: 'docs/a.md', line: 9, against: 'docs/b.md:2', what: 'disagree on the cap; the code says 1500' });
    assert.equal(p.adversary, 'none');
    assert.equal(p.pairs, 'docs/a.md × docs/b.md');
    assert.equal(p.promptLens, '2');
    assert.equal(p.routed, 'Ready — the entry');
    assert.equal(p.clean, 'lib/ — nothing wrong');
});

function seeded(stage, text) {
    const r = tmp('fankeel-gatereport-dec-');
    const dir = path.join(r, TASK);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, stage + '.md'), text);
    fs.mkdirSync(path.join(r, 'docs', 'plans'), { recursive: true });
    fs.writeFileSync(path.join(r, 'docs', 'plans', 'p.md'), PLAN_FILE);
    return r;
}

test('read gives a plan its struck rows, risks and per-task dispatch from the plan file', () => {
    const got = read(seeded('plan', PLAN_REPORT), { stage: 'plan', started: STARTED, moves: [['plan', 1]] });
    assert.equal(got.stage, 'plan');
    assert.deepEqual(got.parts.decisions.struck, [{ promise: 'the old tab', why: 'the user dropped it' }]);
    assert.deepEqual(got.parts.decisions.risks, ['the cap moves — Task 2 — it checks first']);
    assert.deepEqual(got.parts.decisions.tasks.map((t) => t.dispatch), ['implementer, sonnet — transcription.', 'implementer, opus — the tab has to be reasoned about.']);
});

test('read gives a plan no decisions when the plan file is missing or outside the root', () => {
    const missing = read(seeded('plan', PLAN_REPORT.replace('docs/plans/p.md', 'docs/plans/none.md')), { stage: 'plan', started: STARTED, moves: [['plan', 1]] });
    assert.equal(missing.parts.decisions, null);
    const outside = read(seeded('plan', PLAN_REPORT.replace('docs/plans/p.md', '../../etc/p.md')), { stage: 'plan', started: STARTED, moves: [['plan', 1]] });
    assert.equal(outside.parts.decisions, null);
});

test('read gives verify and audit a report instead of null', () => {
    for (const stage of ['verify', 'audit']) {
        const got = read(seeded(stage, '- docs/a.md:4 — x\n'), { stage, started: STARTED, moves: [[stage, 1]] });
        assert.equal(got.stage, stage);
        assert.ok(got.parts, stage);
    }
});
```

In `tests/gatereport.test.js`, replace the test at line 197

```js
test('a session at a stage with no gate page reads as null, its handoff never copied', () => {
    const { r, dir } = root();
    put(path.join(dir, 'verify.md'), 'verified: all\n');
    assert.equal(read(r, { stage: 'verify', started: STARTED, moves: [['verify', 1]] }), null);
});
```

with

In `tests/gatereport.test.js`:

```js
test('a session at a stage with no gate page reads as null, its handoff never copied', () => {
    const { r, dir } = root();
    put(path.join(dir, 'init.md'), 'x\n');
    assert.equal(read(r, { stage: 'init', started: STARTED, moves: [['init', 1]] }), null);
});
```

- [ ] **Step 2: Run them and watch them fail**

```
node --test tests/gatereport-decisions.test.js tests/gatereport.test.js
```
Expected: every `gatereport-decisions` test fails (`p.tasks` undefined, `read` returns null).

- [ ] **Step 3: Write the minimal implementation**

In `lib/gatereport.js`, below the `ITEM` constant, add:

```js
// plan, verify and audit (ready-1): the report lines their templates in lib/stages.js hold.
const PLAN_HEAD = /^(\S+\.md) — (\d+) tasks?\b/;
const PLAN_TASK = /^(\d+)\. (.+?) — (.+)$/;
const CLAIM = /^- (.+) — (held|did not hold)\s*$/;
const PAIR = /^- (\S+?):(\d+) × (\S+?:\d+) — (.+)$/;
// verify keys its lines `- docs: …`; the dash is not part of the key.
const keyedLine = (stage, line) => (stage === 'verify' ? line.replace(/^- /, '') : line);
```

Add three entries to `KEYS` (after `land`):

In `lib/gatereport.js`:

```js
    plan: { constraints: 'constraints', lint: 'lint', reviewer: 'reviewer' },
    verify: { docs: 'docs', 'fixed here': 'fixed', adversary: 'adversary' },
    audit: { adversary: 'adversary', 'pairs disagree': 'pairs', 'prompt lens': 'promptLens', routed: 'routed', clean: 'clean' },
```

Replace `LISTS` with

In `lib/gatereport.js`:

```js
const LISTS = { survey: ['findings'], design: ['files'], build: ['files'], land: ['shipped'], plan: ['tasks'], verify: ['claims'], audit: ['findings'] };
```

In `parseReport`, change both `KEY.exec(line)` calls (the one in `lines.forEach` and the one in the main loop) to `KEY.exec(keyedLine(stage, line))`. Then, immediately before the `if (stage === 'survey' && (m = FINDING.exec(line)))` branch, add:

In `lib/gatereport.js`:

```js
        const head = stage === 'plan' ? PLAN_HEAD.exec(line) : null;
        if (head) {
            parts.planPath = head[1];
            parts.taskCount = Number(head[2]);
            continue;
        }
        const task = stage === 'plan' ? PLAN_TASK.exec(line) : null;
        if (task) {
            parts.tasks.push({ n: Number(task[1]), name: task[2], files: task[3].split(/,\s*/) });
            continue;
        }
        const claim = stage === 'verify' ? CLAIM.exec(line) : null;
        if (claim) {
            parts.claims.push({ what: claim[1], held: claim[2] === 'held' });
            continue;
        }
        const pair = stage === 'audit' ? PAIR.exec(line) : null;
        if (pair) {
            parts.findings.push({ path: pair[1], line: Number(pair[2]), against: pair[3], what: pair[4] });
            continue;
        }
```

and change the survey finding condition to `if ((stage === 'survey' || stage === 'audit') && (m = FINDING.exec(line)))`.

Above `function read(root, data)`, add:

In `lib/gatereport.js`:

```js
// A plan's own file holds what its report line cannot: each task's dispatch
// line (the model, and why when it is above the floor), the coverage rows the
// plan struck with their reason, and the risks. Null for a plan file that is
// absent, will not open, or lies outside the root.
function planDecisions(root, planPath) {
    if (!planPath) return null;
    const file = path.resolve(root, planPath);
    const inside = path.relative(path.resolve(root), file);
    if (!inside || inside.startsWith('..') || path.isAbsolute(inside)) return null;
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    const out = { tasks: [], struck: [], risks: [] };
    let section = '';
    let task = null;
    for (const line of text.split(/\r?\n/)) {
        const h = /^## (.+)$/.exec(line);
        if (h) {
            const t = /^Task (\d+):\s*(.+)$/.exec(h[1].trim());
            task = t ? { n: Number(t[1]), name: t[2].trim(), dispatch: '' } : null;
            if (task) out.tasks.push(task);
            section = task ? 'task' : h[1].trim().toLowerCase();
            continue;
        }
        const d = /^\*\*Dispatch:\*\*\s*(.+)$/.exec(line);
        if (d && task && !task.dispatch) { task.dispatch = d[1].trim(); continue; }
        if (section === 'risks') {
            const r = /^- (.+)$/.exec(line);
            if (r && !NONE.test(r[1])) out.risks.push(r[1].trim());
        }
        if (section === 'coverage') {
            const row = cells(line);
            const why = row && row.length >= 2 ? /^struck\s*[—-]\s*(.+)$/.exec(row[row.length - 1]) : null;
            if (why) out.struck.push({ promise: row[0], why: why[1] });
        }
    }
    return out;
}
```

In `read`, replace the comment and `plain` line

In `lib/gatereport.js`:

```js
    // Only these four have a gate page: plan has its own tab, and no other
    // stage's handoff is copied into the detail.
    const plain = Object.hasOwn(LISTS, stage) ? handoffPath(root, data, stage) : null;
```

with

In `lib/gatereport.js`:

```js
    // These seven stages have a gate page; no other stage's handoff is copied into the detail.
    const plain = Object.hasOwn(LISTS, stage) ? handoffPath(root, data, stage) : null;
```

and, just before the final `return { stage, path: rel(file), ...`, add:

In `lib/gatereport.js`:

```js
    if (stage === 'plan') parts.decisions = planDecisions(root, parts.planPath);
```

- [ ] **Step 4: Run them and watch them pass**

```
node --test tests/gatereport-decisions.test.js tests/gatereport.test.js
```
Expected: all pass, including the survey/design/build/land cases that share `parseReport`.

- [ ] **Step 5: Commit** — `feat: the gate report reader covers plan, verify and audit`

## Task 3: The gate tab draws every stage's decisions

**Files:**
- Modify: `assets/station/gate-tab.js` — `gateStage`, new `gatePlain`, `gatePlan`, `gateVerify`, `gateAudit`, dispatch in `gateTabHtml`
- Modify: `assets/station/i18n.js` — English entries for each new `loc()` key and the reworded `det.gateNoPage`
- Modify: `docs/90-agent/reference/station.md:376-384` — the sentence that says plan's gate is the 計畫 tab
- Test: `tests/station-gate-decisions.test.js`
- Test: `tests/station-gate-tab.test.js` — the "no gate page" test at line 169 changes
- Test: `tests/station-gate-route.test.js` — the tab-hatch test (lines 52-59) lists only four stages and calls verify quiet

**Interfaces:**
- Consumes: `read(root, data).parts` and `.gate.plain` as Task 2 defines them; existing helpers `gateSec(title, n, body)`, `gateKv(rows, cls)`, `gateText(t)`, `gateDisp(d)`, `loc`, `esc`
- Produces: `gateTabHtml(s, g, tasks)` draws plan, verify and audit; every stage's body opens with `<section class="gv-plain" data-block="gate-decisions">` when `g.gate.plain` holds a non-empty string; `gateStage(st)` is true for all seven stages

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing tests**

Create `tests/station-gate-decisions.test.js`:

```js
'use strict';
// ready-1: the gate tab draws plan, verify and audit, and the gate block's `plain`
// (what was done, the result, what the user decides, the risk) on every stage.
const test = require('node:test');
const assert = require('node:assert/strict');

const V = require('../assets/station/station.js');
const { parseReport, derive } = require('../lib/gatereport.js');

const PLAIN = { done: '把計畫拆成兩個 task。', result: '檢查全部通過。', decide: '你要決定先做哪個。', risk: '沒有量過真頁面。' };
const rep = (stage, text, extra, gate) => ({ stage, path: '.fankeel/build/task-20261110T000000/' + stage + '.md', text, gate: gate || null,
    parts: Object.assign(derive(stage, parseReport(stage, text)), extra || {}) });
const Q = [{ question: 'Plan -> Build | f : 先做哪個？', header: 'Plan', multiSelect: false, options: [{ label: 'Go to Build', description: 'a' }] }];
const PLAN = 'docs/plans/p.md — 2 tasks\n\n1. the reader — lib/a.js, tests/a.test.js\n2. the tab — assets/b.js\n\nconstraints: 12 lines, from map.md\nlint: clean\nreviewer: 1 gaps, fixed\n';
const DECISIONS = { tasks: [{ n: 1, name: 'the reader', dispatch: 'implementer, sonnet — transcription.' }, { n: 2, name: 'the tab', dispatch: 'implementer, opus — reasoned' }],
    struck: [{ promise: 'the old tab', why: 'the user dropped it' }], risks: ['the cap moves — Task 2'] };

test('the plan gate lists each task with its files and dispatch, what was struck and the risks', () => {
    const html = V.gateTabHtml({ stage: 'plan', gateAt: 1 }, rep('plan', PLAN, { decisions: DECISIONS }, { questions: Q, plain: PLAIN }), []);
    assert.match(html, /data-block="gate-plan"/);
    assert.match(html, /<b>2<\/b>個 task/);
    assert.match(html, /lib\/a\.js/);
    assert.match(html, /<span class="pv-m">[\s\S]*?sonnet/);
    assert.match(html, /the old tab/);
    assert.match(html, /the user dropped it/);
    assert.match(html, /the cap moves — Task 2/);
    assert.match(html, /reviewer[\s\S]*?1 gaps, fixed/);
});

test('every stage opens with the gate\'s plain four parts, and draws none without them', () => {
    const withPlain = V.gateTabHtml({ stage: 'plan', gateAt: 1 }, rep('plan', PLAN, null, { questions: Q, plain: PLAIN }), []);
    const section = /<section class="gv-plain" data-block="gate-decisions"[^>]*>([\s\S]*?)<\/section>/.exec(withPlain)[1];
    for (const t of Object.values(PLAIN)) assert.ok(section.includes(t), t);
    assert.doesNotMatch(V.gateTabHtml({ stage: 'plan', gateAt: 1 }, rep('plan', PLAN, null, { questions: Q }), []), /gate-decisions/);
    const survey = V.gateTabHtml({ stage: 'survey', gateAt: 1 }, rep('survey', '- a.js:1 — x\n', null, { questions: Q, plain: PLAIN }), []);
    assert.match(survey, /data-block="gate-decisions"/);
});

test('the verify gate lists each claim as held or not, and the docs, fixed and adversary lines', () => {
    const text = '- the hook copies — held\n- the tab draws — did not hold\n- docs: none\n- fixed here: docs/x.md:3\n- adversary: the copy never ran → build\n';
    const html = V.gateTabHtml({ stage: 'verify', gateAt: 1 }, rep('verify', text, null, { questions: Q }), []);
    assert.match(html, /data-block="gate-verify"/);
    assert.match(html, /the hook copies/);
    assert.match(html, /gv-red[^>]*>did not hold/);
    assert.match(html, /the copy never ran → build/);
});

test('the audit gate lists findings, a pair finding with what it disagrees with, and its keyed lines', () => {
    const text = '- docs/a.md:4 — names a file that is gone\n- docs/a.md:9 × docs/b.md:2 — disagree\n\nadversary: none\nclean: lib/ — nothing wrong\n';
    const html = V.gateTabHtml({ stage: 'audit', gateAt: 1 }, rep('audit', text, null, { questions: Q }), []);
    assert.match(html, /data-block="gate-audit"/);
    assert.match(html, /docs\/a\.md<small>:4<\/small>/);
    assert.match(html, /× docs\/b\.md:2/);
    assert.match(html, /lib\/ — nothing wrong/);
});

test('plan report text is escaped', () => {
    const html = V.gateTabHtml({ stage: 'plan' }, rep('plan', 'docs/plans/p.md — 1 tasks\n\n1. <script>alert(1)</script> — a.js\n', null, null), []);
    assert.doesNotMatch(html, /<script>/);
});
```

In `tests/station-gate-tab.test.js`, replace the test at line 169

```js
test('a stage with no gate page says so rather than that its handoff is missing', () => {
    const html = V.gateTabHtml({ stage: 'verify' }, null, []);
    assert.equal(html, '<p class="pv-empty">verify 沒有關卡頁：這頁只列 survey、design、build、land 的 gate 報告；plan 的 gate 在「計畫」tab。</p>');
    assert.doesNotMatch(html, /還沒寫出/);
});
```

with

In `tests/station-gate-tab.test.js`:

```js
test('a stage with no gate page says so rather than that its handoff is missing', () => {
    const html = V.gateTabHtml({ stage: 'init' }, null, []);
    assert.equal(html, '<p class="pv-empty">init 沒有關卡頁：這頁列 survey、design、plan、build、verify、audit、land 各站的 gate 報告。</p>');
    assert.doesNotMatch(html, /還沒寫出/);
});

test('verify, plan and audit are stages with a gate page: no report yet says the handoff is missing', () => {
    for (const stage of ['plan', 'verify', 'audit']) assert.match(V.gateTabHtml({ stage }, null, []), /還沒寫出/);
});
```

- [ ] **Step 2: Run them and watch them fail**

```
node --test tests/station-gate-decisions.test.js tests/station-gate-tab.test.js
```
Expected: the new tests fail (`gateTabHtml` returns the no-page line for plan, verify and audit).

- [ ] **Step 3: Write the minimal implementation**

In `assets/station/gate-tab.js`, replace the `gateStage` function with

```js
        function gateStage(st) { return ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'].indexOf(st) >= 0; }
```

Above `function gateTabHtml`, add:

In `assets/station/gate-tab.js`:

```js
        // The gate block's own `plain` (done, result, decide, risk): what the AI did
        // and what it asks the user to decide. Every stage's gate carries it, and
        // the page opens with it; '' when the block holds none.
        function gatePlain(plain) {
            if (!plain || typeof plain !== 'object') return '';
            var rows = [['done', loc('det.plainDone', '做了什麼')], ['result', loc('det.plainResult', '結果')],
                ['decide', loc('det.plainDecide', '要你決定')], ['risk', loc('det.plainRisk', '沒驗過或風險')]]
                .filter(function (k) { return typeof plain[k[0]] === 'string' && plain[k[0]]; });
            if (!rows.length) return '';
            return '<section class="gv-plain" data-block="gate-decisions" aria-label="' + loc('det.gateDecisions', 'AI 的決策') + '">'
                + rows.map(function (k) { return '<h3>' + k[1] + '</h3><p>' + gateText(plain[k[0]]) + '</p>'; }).join('') + '</section>';
        }
        // The plan gate: the task table (lib/gatereport.js, the report's lines) beside each task's dispatch
        // line from the plan file, what the plan struck and why, and its risks.
        function gatePlan(p) {
            var tasks = p.tasks || [];
            var dec = p.decisions || null;
            var disp = {};
            ((dec && dec.tasks) || []).forEach(function (t) { disp[t.n] = t.dispatch; });
            var struck = (dec && dec.struck) || [];
            var risks = (dec && dec.risks) || [];
            var counts = '<li>' + loc('det.gateNTasks', '<b>{n}</b>個 task', { n: tasks.length }) + '</li>'
                + (struck.length ? '<li>' + loc('det.gateNStruck', '<b>{n}</b>條劃掉', { n: struck.length }) + '</li>' : '')
                + (risks.length ? '<li>' + loc('det.gateNRisks', '<b>{n}</b>項風險', { n: risks.length }) + '</li>' : '');
            var tbl = tasks.length ? '<table class="gv-tbl"><thead><tr><th scope="col">task</th><th scope="col">' + loc('det.gateColFile', '檔') + '</th><th scope="col">'
                + loc('det.gateColDispatch', '派工') + '</th></tr></thead><tbody>' + tasks.map(function (t) {
                    return '<tr><td><span class="pv-num">' + esc(t.n) + '</span> ' + gateText(t.name) + '</td><td>' + (t.files || []).map(function (f) {
                        return '<code class="gv-path">' + esc(f) + '</code>';
                    }).join(' ') + '</td><td class="pv-disp">' + gateDisp(disp[t.n]) + '</td></tr>';
                }).join('') + '</tbody></table>' : '';
            var body = gateSec(loc('det.gateSecTasks', '任務'), tasks.length, tbl)
                + gateSec(loc('det.gateSecStruck', '劃掉的項目'), struck.length, gateKv(struck.map(function (x) { return [gateText(x.promise), gateText(x.why)]; })))
                + gateSec(loc('det.gateSecRisks', '風險'), risks.length, risks.length ? '<ul class="gv-open">' + risks.map(function (x) { return '<li>' + gateText(x) + '</li>'; }).join('') + '</ul>' : '')
                + gateKv([['constraints', gateText(p.constraints)], ['lint', gateText(p.lint)], ['reviewer', gateText(p.reviewer)]], 'gv-checks');
            return { counts: counts, body: body };
        }
        // The verify gate: each claim held or did not, then the docs, fixed and adversary lines.
        function gateVerify(p) {
            var claims = p.claims || [];
            var failed = claims.filter(function (c) { return !c.held; }).length;
            var counts = '<li>' + loc('det.gateNClaims', '<b>{n}</b>項要驗', { n: claims.length }) + '</li>'
                + (failed ? '<li>' + loc('det.gateNNotHeld', '<b>{n}</b>項沒成立', { n: failed }) + '</li>' : '');
            var rows = claims.length ? '<ul class="gv-rows">' + claims.map(function (c) {
                return '<li><code class="gv-path' + (c.held ? '' : ' gv-red') + '">' + (c.held ? 'held' : 'did not hold') + '</code><span>' + gateText(c.what) + '</span></li>';
            }).join('') + '</ul>' : '';
            var body = gateSec(loc('det.gateSecClaims', '驗了什麼'), claims.length, rows)
                + gateKv([['docs', gateText(p.docs)], ['fixed here', gateText(p.fixed)], ['adversary', gateText(p.adversary), 'warn']], 'gv-checks');
            return { counts: counts, body: body };
        }
        // The audit gate: worst-first findings (a pair finding names what it disagrees with), then its keyed lines.
        function gateAudit(p) {
            var f = p.findings || [];
            var counts = '<li>' + loc('det.gateNFindings', '<b>{n}</b>處發現', { n: f.length }) + '</li>';
            var rows = f.length ? '<ul class="gv-rows">' + f.map(function (x) {
                return '<li><code class="gv-path">' + esc(x.path) + '<small>:' + esc(x.line) + '</small></code><span>'
                    + (x.against ? '× <code>' + esc(x.against) + '</code> ' : '') + gateText(x.what) + '</span></li>';
            }).join('') + '</ul>' : '';
            var body = gateSec(loc('det.gateSecFindings', '發現'), f.length, rows)
                + gateKv([['adversary', gateText(p.adversary)], ['pairs disagree', gateText(p.pairs)], ['prompt lens', gateText(p.promptLens)],
                    ['routed', gateText(p.routed)], ['clean', gateText(p.clean)]], 'gv-checks');
            return { counts: counts, body: body };
        }
```

In `gateTabHtml`, replace the no-page message line

In `assets/station/gate-tab.js`:

```js
            if (!g && !gateStage(stage)) return '<p class="pv-empty">' + loc('det.gateNoPage', '{s} 沒有關卡頁：這頁只列 survey、design、build、land 的 gate 報告；plan 的 gate 在「計畫」tab。', { s: esc(stage) }) + '</p>';
```

with

In `assets/station/gate-tab.js`:

```js
            if (!g && !gateStage(stage)) return '<p class="pv-empty">' + loc('det.gateNoPage', '{s} 沒有關卡頁：這頁列 survey、design、plan、build、verify、audit、land 各站的 gate 報告。', { s: esc(stage) }) + '</p>';
```

replace the `drawn` assignment

In `assets/station/gate-tab.js`:

```js
            var drawn = g.stage === 'survey' ? gateSurvey(p) : g.stage === 'design' ? gateDesign(p, s) : g.stage === 'build' ? gateBuild(p, planNewest(tasks))
                : g.stage === 'land' ? gateLand(p, s) : { counts: '', body: '' };
```

with

In `assets/station/gate-tab.js`:

```js
            var drawn = g.stage === 'survey' ? gateSurvey(p) : g.stage === 'design' ? gateDesign(p, s) : g.stage === 'build' ? gateBuild(p, planNewest(tasks))
                : g.stage === 'land' ? gateLand(p, s) : g.stage === 'plan' ? gatePlan(p) : g.stage === 'verify' ? gateVerify(p)
                : g.stage === 'audit' ? gateAudit(p) : { counts: '', body: '' };
```

replace the last line of the function

In `assets/station/gate-tab.js`:

```js
            return head + '<div class="gv-body" data-block="gate-' + esc(g.stage) + '">' + drawn.body + gateRest(p.rest) + '</div>';
```

with

In `assets/station/gate-tab.js`:

```js
            return head + '<div class="gv-body" data-block="gate-' + esc(g.stage) + '">' + gatePlain(g.gate && g.gate.plain) + drawn.body + gateRest(p.rest) + '</div>';
```

and add `gatePlain: gatePlain, gatePlan: gatePlan, gateVerify: gateVerify, gateAudit: gateAudit,` to the returned object.

In `assets/station/i18n.js`, replace the `det.gateNoPage` line with the following, and add the new entries after it:

```js
            'det.gateNoPage': '{s} has no gate page: this tab lists the gate reports of survey, design, plan, build, verify, audit and land.',
            'det.plainDone': 'What was done',
            'det.plainResult': 'Result',
            'det.plainDecide': 'For you to decide',
            'det.plainRisk': 'Not checked, or risk',
            'det.gateDecisions': 'The AI\'s decisions',
            'det.gateNTasks': '<b>{n}</b> tasks',
            'det.gateNStruck': '<b>{n}</b> struck',
            'det.gateNRisks': '<b>{n}</b> risks',
            'det.gateSecTasks': 'Tasks',
            'det.gateSecStruck': 'Struck items',
            'det.gateSecRisks': 'Risks',
            'det.gateNClaims': '<b>{n}</b> claims checked',
            'det.gateNNotHeld': '<b>{n}</b> did not hold',
            'det.gateSecClaims': 'What was checked',
```

In `tests/station-gate-route.test.js`, in the test 'the gate tab is the last, and wears the hatch only at survey, design, build or land with that stage's report', change the stage list and the verify assertion. Replace

```js
    for (const stage of ['survey', 'design', 'build', 'land']) {
```

with, in `tests/station-gate-route.test.js`,

```js
    for (const stage of ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land']) {
```

and, in `tests/station-gate-route.test.js`, replace the line

```js
    assert.match(V.tabsHtml({ id: 's1', stage: 'verify', gateAt: 1 }, 'timeline', { rows: [], events: [], tasks: [], gate: GATE('verify') }), quiet, 'verify has no gate page');
```

with, in `tests/station-gate-route.test.js`,

```js
    assert.match(V.tabsHtml({ id: 's1', stage: 'init', gateAt: 1 }, 'timeline', { rows: [], events: [], tasks: [], gate: GATE('init') }), quiet, 'init has no gate page');
```

Rename that test's title to end `at a stage with a gate page and that stage's report`.

In `docs/90-agent/reference/station.md`, replace the sentence `at plan, verify or audit det.gateNoPage says that stage has no gate page and that plan's is the 計畫 tab` (lines 380-381) with:

```md
a stage with no gate page (any stage but survey, design, plan, build, verify, audit and land) gets det.gateNoPage saying so; plan, verify and audit draw their own report and the gate's `plain` four parts like the other four
```

- [ ] **Step 4: Run them and watch them pass**

```
node --test tests/station-gate-decisions.test.js tests/station-gate-tab.test.js tests/station-i18n.test.js tests/station-mod-gate-tab.test.js tests/station-unreadable-copy.test.js
```
Expected: all pass. If a survey, design, build or land assertion in `station-gate-tab.test.js` breaks on the new `gv-plain` section, the section is emitted only when `gate.plain` is a non-empty string; narrow that assertion, not the section.

- [ ] **Step 5: Commit** — `feat: plan, verify and audit gate pages, and the AI's decisions on every stage`

## Task 4: The phone's gate pane shows the decisions

**Files:**
- Modify: `lib/mobile.js` — `phoneModel` adds `gate.plain`
- Modify: `assets/station/mobile.js:1339-1352` — `gateInner` draws it
- Read: `lib/plain.js` — `plainLines(plain)` (done/result/decide/risk, 「做了什麼：…」 or `Done: …` by the language of `done`)
- Test: `tests/station-mobile-gate-plain.test.js`

**Interfaces:**
- Consumes: `gatereport.read(root, data).gate.plain` (Task 2 makes this available for plan, verify and audit as well); `plainLines(plain) → string`
- Produces: `phone.json` `gate.plain: string[]` — four lines, or `[]` when the gate block has none or lacks a part

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

Create `tests/station-mobile-gate-plain.test.js`:

```js
'use strict';
// ready-1: "手機頁也一樣" — the phone's 關卡 pane lists the gate's plain four parts.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const mobile = require('../lib/mobile.js');
const registry = require('../lib/registry.js');
const P = require('../assets/station/mobile.js');
const tmp = require('./tmp.js');
const PLAIN = require('./plain-fixture.js');

const NOW = Date.parse('2026-11-10T10:00:00.000Z');
const SID = 'bbbbbbbb-1111-4111-8111-00000000000c';
const STARTED = '2026-09-11T10:00:00.000Z';
const TASK = '.fankeel/build/task-20260911T100000';
const Q = [{ question: '核准這份 plan？', header: 'Plan', multiSelect: false, options: [{ label: '核准', description: 'a' }, { label: '再想想' }] }];
const row = (o) => Object.assign({ sessionId: SID, task: 't', project: '', stage: 'plan', route: ['plan', 'build'], state: 'live', updated: NOW - 60e3, ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null }, o);
const model = (root, sessions) => ({ registries: [{ root, profiles: {}, sessions }] });
const look = () => ({ attached: false, waiting: null, background: [], holdUntil: null, chat: [] });

function fixture(plain) {
    const r = tmp('fankeel-mobile-gate-plain-');
    registry.ensureLayout(r);
    registry.writeSession(r, SID, { task: 't', stage: 'plan', route: ['plan', 'build'], active: true, started: STARTED, moves: [['plan', 1]] });
    const dir = path.join(r, TASK);
    fs.mkdirSync(dir, { recursive: true });
    const gate = Object.assign({ questions: Q, next: 'n' }, plain ? { plain } : {});
    fs.writeFileSync(path.join(dir, 'plan.md'), 'docs/plans/p.md — 1 tasks\n\n1. a — b.js\n\n```json gate\n' + JSON.stringify(gate) + '\n```\n');
    return r;
}
const held = () => row({ pending: { questions: Q, until: NOW + 60e3, at: NOW - 1e3 }, gateAt: NOW - 1e3 });

test('phoneModel: a held plan gate carries its plain four parts as four lines', () => {
    const p = mobile.phoneModel(model(fixture(PLAIN), [held()]), SID, NOW, new Set(), look);
    assert.equal(p.gate.plain.length, 4);
    assert.ok(p.gate.plain[0].includes(PLAIN.done));
    assert.ok(p.gate.plain[3].includes(PLAIN.risk));
});

test('phoneModel: a gate block with no plain, or a part missing, carries no lines', () => {
    assert.deepEqual(mobile.phoneModel(model(fixture(null), [held()]), SID, NOW, new Set(), look).gate.plain, []);
    assert.deepEqual(mobile.phoneModel(model(fixture({ done: 'x' }), [held()]), SID, NOW, new Set(), look).gate.plain, []);
});

const HOME = { host: 'h', at: NOW, gates: [], tasks: [], done: [] };
const phoneGate = (plain) => ({ id: SID, root: '/w', task: 't', project: 'proj', stage: 'plan', route: [], state: 'gate', attached: false, waiting: null,
    chat: [], gate: { questions: Q, since: NOW - 60e3, until: NOW + 240e3, page: null, plain }, background: [], at: NOW });

test('the 關卡 pane draws each plain line above the questions, escaped; no lines, no block', () => {
    const html = P.screen(HOME, P.parseRoute('#/s/' + SID + '/gate'), NOW, { mode: 'app' }, phoneGate(['做了什麼：拆成兩個 task', 'risk <b>x</b>']));
    assert.match(html, /data-block="m-gate-plain"/);
    assert.match(html, /做了什麼：拆成兩個 task/);
    assert.doesNotMatch(html, /<b>x<\/b>/);
    assert.ok(html.indexOf('m-gate-plain') < html.indexOf('class="ov-list"'));
    assert.doesNotMatch(P.screen(HOME, P.parseRoute('#/s/' + SID + '/gate'), NOW, { mode: 'app' }, phoneGate([])), /m-gate-plain/);
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/station-mobile-gate-plain.test.js
```
Expected: `p.gate.plain` is undefined; no `m-gate-plain` block.

- [ ] **Step 3: Write the minimal implementation**

In `lib/mobile.js`, add near the top, after the `gatereport` require:

```js
const { plainLines } = require('./plain.js');
```

and above `function phoneModel`, add:

In `lib/mobile.js`:

```js
// The gate block's `plain` as four labelled lines for the phone's 關卡 pane, or
// none when the block holds no plain or lacks a part.
const PLAIN_KEYS = ['done', 'result', 'decide', 'risk'];
function plainOf(plain) {
    const whole = plain && typeof plain === 'object' && PLAIN_KEYS.every((k) => typeof plain[k] === 'string' && plain[k].trim());
    return whole ? plainLines(plain).split('\n') : [];
}
```

In `phoneModel`, inside `if (gate) {`, after the `gate.page = ...` line, add:

In `lib/mobile.js`:

```js
        gate.plain = plainOf(rep && rep.gate ? rep.gate.plain : null);
```

In `assets/station/mobile.js`, in `gateInner`, change the return so the plain block comes first. Replace

```js
        return (num(p.gate.until) ? '<p class="sc-left">' + ic('timer') + t('gc.left', { t: clock(p.gate.until - at) }) + '</p>' : '')
            + '<ol class="ov-list">'
```

with

In `assets/station/mobile.js`:

```js
        var plain = Array.isArray(p.gate.plain) && p.gate.plain.length
            ? '<div data-block="m-gate-plain">' + p.gate.plain.map(function (l) { return '<p class="sc-left">' + esc(l) + '</p>'; }).join('') + '</div>' : '';
        return (num(p.gate.until) ? '<p class="sc-left">' + ic('timer') + t('gc.left', { t: clock(p.gate.until - at) }) + '</p>' : '')
            + plain + '<ol class="ov-list">'
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/station-mobile-gate-plain.test.js tests/station-mobile-gate-page.test.js tests/mobile-gate-page.test.js
```
Expected: all pass.

- [ ] **Step 5: Commit** — `feat: the phone's gate pane lists the gate's plain four parts`

## Task 5: Measure the real pages at 305px and fix what survives

**Files:**
- Modify: `assets/station/station.css:2016-2021` — the `@media (max-width:480px)` block
- Read: `tests/fixtures/focus-station.js` — starts a real station (`serve`) on `--port` with a seeded registry and prints `http://127.0.0.1:<port>/m` when ready
- Read: `scripts/render.js` — `--layout --viewport 305,900 --out <dir>` writes `render.layout.json` whose `overflow` lists `page` and `<block> x`
- Test: `tests/station-real-305.test.js`

**Interfaces:**
- Consumes: `findBrowser()` from `scripts/render.js`; `tmp()` from `tests/tmp.js`
- Produces: none

**Dispatch:** implementer, sonnet, high — a measurement picks the fix: the test is expected to name `mast x` on `#/`, `#/live`, `#/sessions`, `#/days`, `#/settings`, `#/docs`, and if hiding the label does not clear it the implementer has to reason from the block the test names; sonnet at high effort is cheaper than opus for that.

Measured 2026-11-10 with a station started from HEAD (`tests/fixtures/focus-station.js`, render.js at 305,900): `overflow` was `["page","mast x"]` on #/, #/live, #/sessions, #/days, #/settings and #/docs, and empty on #/projects and #/weekly. The only block named is the header: its five items (brand 44, server pill 36, language button 79, theme group 48, bell 44) plus four 4px gaps and 2×16px padding come to about 307px.

- [ ] **Step 1: Write the failing test**

Create `tests/station-real-305.test.js`:

```js
'use strict';
// station-88: station-reflow-305.test.js measured a stand-in header. This starts a real
// station (tests/fixtures/focus-station.js) and shoots each page at 305px; a page
// that scrolls sideways reports `page`, and the block that pushed it `<block> x`.
// Needs FANKEEL_BROWSER set to chrome.exe's full path.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { findBrowser } = require('../scripts/render.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const ROOT = path.join(__dirname, '..');
const PORT = 28893;
const ROUTES = ['', 'live', 'sessions', 'days', 'projects', 'settings', 'docs', 'weekly'];

function station() {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [path.join(ROOT, 'tests', 'fixtures', 'focus-station.js'), '--port', String(PORT)], { cwd: ROOT, windowsHide: true });
        let seen = '';
        const timer = setTimeout(() => { child.kill(); reject(new Error('the fixture station did not start: ' + seen)); }, 60000);
        child.stdout.on('data', (d) => {
            seen += d;
            if (seen.includes(':' + PORT + '/m')) { clearTimeout(timer); resolve(child); }
        });
        child.on('error', reject);
    });
}

test('no page of a real station scrolls sideways at 305px @slow', { skip }, async () => {
    const child = await station();
    try {
        const bad = [];
        for (const route of ROUTES) {
            const out = tmp('fankeel-r305-');
            const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'render.js'), 'http://127.0.0.1:' + PORT + '/#/' + route, '--layout', '--viewport', '305,900', '--out', out],
                { encoding: 'utf8', windowsHide: true, timeout: 120000 });
            assert.equal(r.status, 0, '#/' + route + ': ' + r.stderr + r.stdout);
            const layout = JSON.parse(fs.readFileSync(path.join(out, 'render.layout.json'), 'utf8'));
            if (layout.overflow.length) bad.push('#/' + route + ' overflows: ' + layout.overflow.join(', '));
        }
        assert.deepEqual(bad, []);
    } finally {
        child.kill();
    }
});
```

- [ ] **Step 2: Run it and watch it fail**

```
FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node --test --test-timeout=300000 tests/station-real-305.test.js
```
Expected: fails with `#/ overflows: page, mast x` and the same for live, sessions, days, settings and docs.

- [ ] **Step 3: Write the minimal fix**

In `assets/station/station.css`, in the `@media (max-width:480px){` block at lines 2016-2021, after the line `  :root[data-style=keel] .mast{gap:4px}`, add:

```css
  /* measured 2026-11-10 on a real station: the header's five items need 307px of 305. The language
     button keeps its globe (its aria-label names it); the current-language text and the chevron go. */
  :root[data-style=keel] .mast .langbtn #langcur,:root[data-style=keel] .mast .langbtn .chev{display:none}
```

- [ ] **Step 4: Run it and watch it pass**

```
FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node --test --test-timeout=300000 tests/station-real-305.test.js tests/station-reflow-305.test.js
```
Expected: pass. If the new test still names a block, fix that block in the page's own rule within the same `@media (max-width:480px)` block and re-run; do not weaken the assertion.

- [ ] **Step 5: Commit** — `fix: the real pages stop scrolling sideways at 305px`

## Task 6: Screenshot-directory copy and the weekly zero cell

**Files:**
- Modify: `assets/station/gate-tab.js:130` — `det.gateShotUnreadable` default text
- Modify: `assets/station/i18n.js:447` — its English entry
- Modify: `assets/station/weekly-page.css:46` — `.wk-t td.r.z`
- Test: `tests/station-unreadable-copy.test.js`
- Test: `tests/station-contrast-faint.test.js`

**Interfaces:**
- Consumes: `det.gateRunUnreadable` (gate-tab.js:200), whose wording is the model
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

This task runs after Task 3 and Task 5 have landed their edits to `gate-tab.js` and `i18n.js`; the line numbers are those of HEAD 9752f929d and shift by the lines Task 3 adds, so match on the text, not the number.

- [ ] **Step 1: Write the failing tests**

In `tests/station-unreadable-copy.test.js`, add after the second test:

```js
test('the design gate names the cause and the next step when the screenshot directory will not open', () => {
    const text = 'Add a tab.\n';
    const parts = Object.assign(derive('design', parseReport('design', text)),
        { mockup: { path: '.fankeel/build/m/mockup.html', href: 'file:///r/mockup.html', shot: null, shotUnreadable: '.fankeel/build/m' } });
    const rep = { stage: 'design', path: '.fankeel/build/t/design.md', text, gate: null, parts };
    const html = V.gateTabHtml({ stage: 'design' }, rep, []);
    assert.ok(html.includes('讀不到截圖目錄 <code>.fankeel/build/m</code>：目錄在，但打不開。' + NEXT), html);
});
```

and in the test `both English strings carry the same next step`, add after its last assertion:

In `tests/station-unreadable-copy.test.js`:

```js
    assert.ok(i18n.includes("'det.gateShotUnreadable': 'Cannot read the screenshot directory {path}: it is there, but will not open. " + NEXT_EN + "'"));
```

In `tests/station-contrast-faint.test.js`, add at the end:

```js
test('the weekly table\'s zero cells are set in --muted, not --faint', () => {
    const weekly = read('weekly-page.css');
    assert.doesNotMatch(weekly, /\.wk-t td\.r\.z\{[^}]*color:var\(--faint\)/);
    assert.match(weekly, /\.wk-t td\.r\.z\{color:var\(--muted\);font-weight:500\}/);
});
```

- [ ] **Step 2: Run them and watch them fail**

```
node --test tests/station-unreadable-copy.test.js tests/station-contrast-faint.test.js
```
Expected: the three new assertions fail (the old two-part copy; `--faint`).

- [ ] **Step 3: Write the minimal implementation**

In `assets/station/gate-tab.js`, change the default text of `det.gateShotUnreadable` from `'讀不到截圖目錄 {path}：目錄在，但打不開。'` to:

```js
'讀不到截圖目錄 {path}：目錄在，但打不開。檢查檔案權限或有沒有被其他程式鎖住，再重新整理頁面。'
```

In `assets/station/i18n.js`, replace the `det.gateShotUnreadable` entry with:

```js
            'det.gateShotUnreadable': 'Cannot read the screenshot directory {path}: it is there, but will not open. Check its permissions or whether another program has it locked, then reload the page.',
```

In `assets/station/weekly-page.css`, replace line 46 with:

```css
.wk-t td.r.z{color:var(--muted);font-weight:500}
```

- [ ] **Step 4: Run them and watch them pass**

```
node --test tests/station-unreadable-copy.test.js tests/station-contrast-faint.test.js tests/station-i18n.test.js tests/station-weekly-page.test.js
```
Expected: all pass.

- [ ] **Step 5: Commit** — `fix: screenshot-directory copy names a next step; weekly zero cells clear 4.5:1`

## Coverage

| promise | task |
|---|---|
| stage agent 報告寫錯樹 — 條目指向 hooks/gate.js，沒有任何 commit 修過它（git log 無相關），屬實 — do now | Task 1 |
| 真頁面 305px 橫向捲動未量 — 條目說只改了 padding 沒量真頁，沒有後續紀錄 — do now | Task 5 |
| 其他讀不到文案與弱色 — 條目指向 gate-tab.js:120、weekly-page.css:46，兩處都是上一輪 review 留下的小修 — do now | Task 6 |
| 每站 gate 要看得到 AI 決策 — 讀了 lib/gatereport.js:257-259 與 assets/station/gate-tab.js:212-217，plan、verify、audit 的 gate 頁確實不畫內容 — needs the user（見 gate 第三題） | Task 2, Task 3, Task 4 |
| plan、verify、audit 的 gate 頁目前不畫報告，要做嗎？ -> 三站都做 (survey gate answer, `survey-answer.md`) | Task 2, Task 3, Task 4 |
| do now：自訂預答攔截規則；stage agent 報告寫錯樹；hook 每次記下花了幾秒；真頁面 305px 橫向捲動未量；其他讀不到文案與弱色；別人在跑時 suite 減半 worker；標題版本測試補陷阱；URL 緊貼全形標點會壞掉（本輪新增） | Task 1, Task 5, Task 6 (group B's three; the rest belong to groups A, C, D, E, F) |
